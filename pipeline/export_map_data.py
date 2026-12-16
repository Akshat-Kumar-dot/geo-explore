"""Export the mine data for the website, with every record traceable to its source row.

Run build_iron_inventory.py first (and make_review_sheet.py, if you want hand-checked
minerals to show on the map). Writes to public/data/:

  india_mines.csv / .geojson / .kml       all Indian mine outlines (Maus et al. 2022)
  iron_belt_mines.csv / .geojson / .kml   outlines in the three iron belts, plus the GEM
                                          iron mines there that have no outline
  source_rows.json                        the untouched source row behind each record

The website draws the GeoJSON files it offers for download, so what is on the map is
exactly what is in the files. `row` numbers are the ones Excel shows (header = row 1).
"""
import json
from html import escape
from pathlib import Path

import geopandas as gpd
import pandas as pd
import pyogrio
from openpyxl.utils import get_column_letter

from build_iron_inventory import APPROX_EXTRA_KM, BELTS, METRIC_CRS, RAW, belt_of

ROOT = Path(__file__).resolve().parent.parent
PROCESSED = ROOT / "data" / "processed"
REVIEW = ROOT / "data" / "review" / "belt_polygon_review.xlsx"
OUT = ROOT / "public" / "data"

MAUS = RAW / "global_mining_polygons_v2.gpkg"
GEM = sorted((RAW / "gem").glob("*.xlsx"))[-1]
JASANSKY = RAW / "mine_production" / "data" / "facilities.gpkg"
GEM_SHEET = "Main Data"
NO_OUTLINE_KM = 2  # a GEM mine further than this from every outline counts as having none


def rel(p: Path) -> str:
    return p.relative_to(ROOT).as_posix()


def maps_link(lat: float, lon: float) -> str:
    return f"https://www.google.com/maps/@?api=1&map_action=map&center={lat:.6f},{lon:.6f}&zoom=15&basemap=satellite"


def plain(v):
    """A JSON-safe copy of a cell; blank cells become None."""
    if v is None or (not isinstance(v, (list, tuple)) and pd.isna(v)):
        return None
    return v.item() if hasattr(v, "item") else v if isinstance(v, (int, float, str, bool)) else str(v)


def load_outlines() -> gpd.GeoDataFrame:
    """Processed Indian polygons with the row id (fid) each one has in the Maus file."""
    polys = gpd.read_file(PROCESSED / "india_mining_polygons.geojson")
    raw = pyogrio.read_dataframe(MAUS, where="ISO3_CODE = 'IND'", fid_as_index=True)
    moved = sum(a.symmetric_difference(b).area > 1e-10 for a, b in zip(raw.geometry, polys.geometry))
    if len(raw) != len(polys) or moved:
        raise ValueError("Processed polygons no longer line up with the Maus file; rerun build_iron_inventory.py")
    polys["source_row"] = raw.index.to_numpy()
    centre = polys.geometry.representative_point()
    polys["lat"], polys["lon"] = centre.y.round(6), centre.x.round(6)
    polys["area_ha"] = (polys["area_km2"] * 100).round(1)
    polys["iron_tag"] = [next((f"{b}km" for b in (0, 1, 2) if r[f"iron_{b}km"]), "none") for _, r in polys.iterrows()]
    return polys


def add_iron_match(polys: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    """The iron mine behind each polygon's iron tag.

    The tag gives mines with an approximate location APPROX_EXTRA_KM of slack, so the
    match uses the same rule: the mine that wins is the one that earned the tag.
    """
    pts = gpd.read_file(PROCESSED / "iron_points.geojson")
    polys_m, pts_m = polys.to_crs(METRIC_CRS), pts.to_crs(METRIC_CRS)
    slack = (pts["precision"] == "approximate") * APPROX_EXTRA_KM
    best = []
    for geom in polys_m.geometry:
        km = pts_m.distance(geom) / 1000
        rank = pd.DataFrame({"eff": (km - slack).clip(lower=0), "km": km}).sort_values(["eff", "km"])
        best.append((rank.index[0], rank["km"].iloc[0]))
    hit = pts.loc[[i for i, _ in best]].reset_index(drop=True)
    kind = hit["source"].str.split(":").str[0]
    polys["iron_mine"] = hit["name"]
    polys["iron_mine_km"] = [round(km, 2) for _, km in best]
    polys["iron_mine_location"] = hit["precision"]
    polys["iron_mine_status"] = hit["status"]
    polys["iron_mine_dataset"] = kind.map({"gem": "GEM", "jasansky2023": "Jasansky"})
    polys["iron_mine_id"] = hit["source"].str.split(":").str[1]
    return polys


def add_review(polys: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    """Minerals typed into the review workbook, so hand-checked labels reach the map."""
    polys["checked_mineral"] = None
    if REVIEW.exists():
        typed = pd.read_excel(REVIEW, sheet_name="Polygons").set_index("poly_id")["commodity"]
        polys["checked_mineral"] = polys["poly_id"].map(typed.where(typed.notna(), None))
    return polys


def mines_without_outline(polys: gpd.GeoDataFrame, gem: pd.DataFrame) -> gpd.GeoDataFrame:
    mines = gpd.GeoDataFrame(gem, geometry=gpd.points_from_xy(gem["lon"], gem["lat"]), crs=4326)
    mines["belt"] = mines.geometry.apply(belt_of)
    mines = mines[mines["belt"].notna()]
    belt_m, mines_m = polys[polys["belt"].notna()].to_crs(METRIC_CRS), mines.to_crs(METRIC_CRS)
    mines["nearest_outline_km"] = [round(belt_m.distance(g).min() / 1000, 2) for g in mines_m.geometry]
    mines = mines[mines["nearest_outline_km"] > NO_OUTLINE_KM]
    return gpd.GeoDataFrame({
        "id": mines["GEM asset ID"], "shape": "point", "belt": mines["belt"],
        "lat": mines["lat"].round(6), "lon": mines["lon"].round(6), "iron_tag": "gem mine",
        "iron_mine": mines["Asset name (English)"], "iron_mine_km": 0.0,
        "iron_mine_location": mines["Coordinate accuracy"], "iron_mine_status": mines["Operating status"],
        "iron_mine_dataset": "GEM", "iron_mine_id": mines["GEM asset ID"],
        "nearest_outline_km": mines["nearest_outline_km"],
        "source_file": rel(GEM), "source_row": mines["excel_row"],
    }, geometry=mines.geometry, crs=4326).sort_values(["belt", "iron_mine"])


def write_kml(path: Path, title: str, gdf: gpd.GeoDataFrame) -> None:
    ring = lambda r: " ".join(f"{x:.6f},{y:.6f}" for x, y in r.coords)
    marks = []
    for r in gdf.itertuples():
        if r.geometry.geom_type == "Point":
            geom = f"<Point><coordinates>{r.geometry.x:.6f},{r.geometry.y:.6f}</coordinates></Point>"
            name = r.iron_mine
        else:
            holes = "".join(f"<innerBoundaryIs><LinearRing><coordinates>{ring(h)}</coordinates></LinearRing></innerBoundaryIs>"
                            for h in r.geometry.interiors)
            geom = ("<Polygon><outerBoundaryIs><LinearRing><coordinates>"
                    f"{ring(r.geometry.exterior)}</coordinates></LinearRing></outerBoundaryIs>{holes}</Polygon>")
            name = r.id
        note = f"Source: {r.source_file}, row {r.source_row}. Nearest iron mine: {r.iron_mine} ({r.iron_mine_km} km)."
        marks.append(f"<Placemark><name>{escape(str(name))}</name><description>{escape(note)}</description>"
                     f"<styleUrl>#mine</styleUrl>{geom}</Placemark>")
    path.write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document>'
        f"<name>{escape(title)}</name>"
        '<Style id="mine"><LineStyle><color>ff00a5ff</color><width>2</width></LineStyle>'
        "<PolyStyle><color>3300a5ff</color></PolyStyle></Style>\n" + "\n".join(marks) + "\n</Document></kml>\n",
        encoding="utf-8")


def write_layer(name: str, title: str, gdf: gpd.GeoDataFrame) -> None:
    gdf = gdf.reset_index(drop=True)
    gdf["maps_link"] = [maps_link(a, o) for a, o in zip(gdf["lat"], gdf["lon"])]
    table = pd.DataFrame(gdf.drop(columns="geometry"))
    # utf-8-sig so Excel shows mine names with accents correctly.
    table.to_csv(OUT / f"{name}.csv", index=False, encoding="utf-8-sig")
    features = [{
        "type": "Feature", "id": i,
        "properties": {"row": i + 2, **{k: plain(v) for k, v in rec.items()}},
        "geometry": json.loads(json.dumps(geom.__geo_interface__), parse_float=lambda x: round(float(x), 6)),
    } for i, (rec, geom) in enumerate(zip(table.to_dict("records"), gdf.geometry))]
    (OUT / f"{name}.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "name": name, "features": features},
                   ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    write_kml(OUT / f"{name}.kml", title, gdf)
    print(f"{name}: {len(gdf)} records ({gdf['shape'].value_counts().to_dict()})")


def source_rows(polys: gpd.GeoDataFrame, gem_all: pd.DataFrame, used_gem: set, used_jas: set) -> dict:
    maus = pyogrio.read_dataframe(MAUS, where="ISO3_CODE = 'IND'", fid_as_index=True)
    jas = pyogrio.read_dataframe(JASANSKY, fid_as_index=True)
    gem_cols = [c for c in gem_all.columns if c not in ("lat", "lon", "excel_row")]
    return {
        "maus": {
            "file": rel(MAUS), "table": "mining_polygons", "total": pyogrio.read_info(MAUS)["features"],
            "rows": {int(fid): {"fid": int(fid), "ISO3_CODE": r.ISO3_CODE, "COUNTRY_NAME": r.COUNTRY_NAME,
                                "AREA": float(r.AREA), "geometry": f"POLYGON with {len(r.geometry.exterior.coords)} points, "
                                f"starting at {r.geometry.exterior.coords[0][0]:.6f} {r.geometry.exterior.coords[0][1]:.6f}"}
                     for fid, r in zip(maus.index, maus.itertuples())},
        },
        "gem": {
            "file": rel(GEM), "table": GEM_SHEET, "total": len(gem_all),
            "letters": {c: get_column_letter(i + 1) for i, c in enumerate(gem_cols)},
            "rows": {r["GEM asset ID"]: {"row": int(r["excel_row"]), "values": {c: plain(r[c]) for c in gem_cols}}
                     for _, r in gem_all[gem_all["GEM asset ID"].isin(used_gem)].iterrows()},
        },
        "jasansky": {
            "file": rel(JASANSKY), "table": pyogrio.list_layers(JASANSKY)[0][0], "total": len(jas),
            "rows": {r["facility_id"]: {"row": int(fid), "values": {c: plain(r[c]) for c in jas.columns if c != "geometry"}}
                     for fid, r in jas[jas["facility_id"].isin(used_jas)].iterrows()},
        },
    }


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    gem = pd.read_excel(GEM, sheet_name=GEM_SHEET)
    gem["excel_row"] = gem.index + 2
    coords = gem["Coordinates"].astype(str).str.split(",", n=1, expand=True).apply(pd.to_numeric, errors="coerce")
    gem["lat"], gem["lon"] = coords[0], coords[1]

    polys = add_review(add_iron_match(load_outlines()))
    polys["id"], polys["shape"], polys["source_file"] = polys["poly_id"], "outline", rel(MAUS)
    cols = ["id", "shape", "belt", "area_ha", "lat", "lon", "iron_tag", "iron_mine", "iron_mine_km",
            "iron_mine_location", "iron_mine_status", "iron_mine_dataset", "iron_mine_id",
            "checked_mineral", "source_file", "source_row", "geometry"]

    points = mines_without_outline(polys, gem[gem["Country/area"] == "India"].copy())
    iron = pd.concat([polys[polys["belt"].notna()][cols].sort_values(["belt", "id"]), points], ignore_index=True)
    iron = gpd.GeoDataFrame(iron[[*cols[:-3], "nearest_outline_km", *cols[-3:]]], geometry="geometry", crs=4326)

    write_layer("india_mines", "All mine outlines in India", polys[cols])
    write_layer("iron_belt_mines", "Iron belt mines", iron)

    used = pd.concat([polys[["iron_mine_dataset", "iron_mine_id"]], points[["iron_mine_dataset", "iron_mine_id"]]])
    ids = lambda d: set(used.loc[used["iron_mine_dataset"] == d, "iron_mine_id"])
    rows = source_rows(polys, gem, ids("GEM"), ids("Jasansky"))
    (OUT / "source_rows.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("source rows:", {k: len(v["rows"]) for k, v in rows.items()})


if __name__ == "__main__":
    main()
