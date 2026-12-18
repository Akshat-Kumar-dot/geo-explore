# GeoExplore

A map of mine outlines in India, for building the iron ore mine detection dataset. Every mine on
the map can be traced back to the row it came from in the original dataset, and everything on the
map can be downloaded.

## What it shows

| View | Records | What they are |
| --- | --- | --- |
| **All mines** | 1,204 outlines | Every Indian mine outline in Maus et al. 2022, any mineral |
| **Iron mines** | 184 outlines + 17 points | Outlines inside the three iron belts, plus iron mines there that have no outline |

Tick **All GEM iron mines** on the map to see every iron mine in the GEM tracker: 980 worldwide, 252 of them in India.
A solid dot is an exact location and a hollow one is approximate. Click a dot for its name, coordinates and source row.

Click a mine to open its card. It gives the nearest GEM iron mine with its coordinates and distance, and **Show on map**
brings both into view. The **Source** part of the card opens:

1. **Original source:** the row in the Maus file and the row in the GEM spreadsheet.
2. **How we got it:** the steps from that row to this record.
3. **Current data file:** the row in the CSV that the map uses.

**Download data** has each person's reviewed data, their drawn outlines, the current map files (CSV, GeoJSON, KML) and the original source files.

## Reviewing sites

Next to **Original** in the top bar there is one button per reviewer. **Original** shows the data as it came
and can't be changed. Opening a person's review shows their tags on the same map.

1. Click your name, then **Yes, let me edit**. If you are not listed, use **New review**.
2. Open a site, look at the image and add a tag. The site is then marked as reviewed. Use **Check again** for sites
   you want to come back to.
3. Press **Next not reviewed** (or `N`) to go on. Keys `1` to `9` add the first nine tags.

The switch at the top of the map changes between **Original data** and the reviewer's tags (key `O`). Original data
colours each site by its iron match, and the filter changes to match, so you can start with the sites that have an iron
mine inside. Tagging works in both. The card also says what the original data suggests for that site, and
**How to choose a tag** lists what every tag means.

**Edit tags** changes your tags. Each one has a name, a colour, a meaning and a status. The status sets the training label:

| Tag status | `label` in the download |
| --- | --- |
| Mine | `mine` |
| Not a mine | `not_mine` |
| Unsure | `unsure` |
| Just a note | no label |

If a site has both a "Mine" and a "Not a mine" tag, its label is `conflict`. Fix those before training.

### Drawing outlines

The original outlines are rough and were drawn from images of about 2019, so you can draw better ones. The original
outlines are never changed. Yours are saved separately, in `outlines/<your name>.geojson`.

1. Open a mine in your review. **Edit a copy** starts from the original outline and **Draw new** from an empty map.
   For a mine that is not in the list, close the card and use **Draw a new mine**.
2. Click along the edge of the mine, then click the first corner again (or press `Enter`) to close the outline.
3. Drag a white corner to move it, drag a blue dot to add one, and right-click a corner to remove it.
   `Ctrl+Z` undoes and `Ctrl+Y` redoes.
4. Press **Check on Sentinel-2**. If the mine looks bigger or smaller there, change the outline to match, then save.

The switch at the bottom of the map changes the background. **Photo** is Esri's sharp photo, with the day it was taken.
**Sentinel-2** is the kind of image the model learns from, and you can choose its date.

**Train on the image the outline was checked on.** Its id and date are saved with every outline (`sentinel_id` and
`sentinel_date`). Mines grow, so an outline from one year does not fit an image from another.

Zoom in while drawing. A corner can only be placed as exactly as one screen pixel, and the tool warns you when that is
more than 5 m. Outlines whose sides cross, or that fall outside India, can't be saved.

**Drawn in Google Earth?** In Google Earth use **File > Export as KML file**, then press **From Google Earth** on a mine's
card, or **Import from Google Earth** on the map for mines that are not in the list. Each polygon in the file opens in
the drawing tool exactly as drawn. Check it on Sentinel-2 and save it, and it is stored like any other outline
(`made` is `google-earth`). Holes are left out, and KMZ files must be unzipped first.

### Sharing your work

Every change is saved straight away in `reviews/<your name>.json`. **Save** does the same on demand and shows when the site was last saved. The original data is never touched. To send your work
to the others, and get theirs:

```
git add reviews outlines
git commit -m "Update my review"
git pull
git push
```

Go back to the GeoExplore tab after a pull and the new reviews appear. There are no merge conflicts as long as each
person only edits their own review. Other people's reviews open as view only for that reason.

Saving needs `npm run dev`. A copy made with `npm run build` shows the reviews but can't change them.

### The iron match is not a label

The sources do not say what each outline produces. An outline is matched to iron by its distance to
a known iron mine:

| Match | Outlines in the three belts |
| --- | --- |
| Iron mine inside the outline | 78 |
| Within 1 km | 44 |
| Within 2 km | 27 |
| None within 2 km | 35 |

Mines whose location GEM marks as approximate get 3 km of extra slack. Manganese mines sit close to
iron mines around Joda and Barbil, so check each outline by hand before using it as a training label.

## Running it

Needs Node 20 or later.

```
npm install
npm run dev
```

Then open http://localhost:5173. `npm run build` makes a production build in `dist/`, and
`npm run lint` runs the linter.

The map data in `public/data/` is in git. The original files in `data/raw/` are not, because of
their size. Without them the map still works, and the download list links to the official pages only.

## Sources

| Dataset | Used for | Licence | Where it goes |
| --- | --- | --- | --- |
| [Maus et al. 2022, Global-scale mining polygons v2](https://doi.org/10.1594/PANGAEA.942325) | Outlines | CC BY-SA 4.0 | `data/raw/global_mining_polygons_v2.gpkg` |
| [Global Energy Monitor, Global Iron Ore Mines Tracker, September 2026 (V1)](https://globalenergymonitor.org/projects/global-iron-ore-mines-tracker/) | Iron mine names, locations, status | CC BY 4.0 | `data/raw/gem/*.xlsx` |
| [Jasansky et al. 2023, Open database on global coal and metal mine production](https://zenodo.org/records/7369478) | Read by `build_iron_inventory.py`; not shown on the map | CC BY 4.0 | `data/raw/open_database_mine_production.zip`, unzipped to `data/raw/mine_production/` |
| Extra iron mine points (optional) | Mines GEM does not list | | `data/raw/iron_points_extra.csv` with `name,lat,lon,source[,precision]` |

Two free services are used live, without a key: [Earth Search](https://earth-search.aws.element84.com/v1) for Sentinel-2
("Contains modified Copernicus Sentinel data") and Esri World Imagery for the photos and their dates. Check Esri's terms
before publishing outlines that were traced from its photos. Outlines are drawn with
[Terra Draw](https://github.com/JamesLMilner/terra-draw) (MIT).

## Rebuilding the data

```
python -m venv pipeline/.venv
pipeline/.venv/Scripts/python.exe -m pip install geopandas pyogrio shapely pandas openpyxl

pipeline/.venv/Scripts/python.exe pipeline/build_iron_inventory.py
pipeline/.venv/Scripts/python.exe pipeline/make_review_sheet.py
pipeline/.venv/Scripts/python.exe pipeline/export_map_data.py
```

| Script | What it does | Writes |
| --- | --- | --- |
| `build_iron_inventory.py` | Takes the Indian outlines from Maus, marks the ones in the three belts, and measures the distance to iron mines | `data/processed/` |
| `make_review_sheet.py` | Makes the workbook for checking the belt outlines by hand. Running it again keeps what you typed | `data/review/belt_polygon_review.xlsx` |
| `export_map_data.py` | Writes the files the map uses, with the source row of every record | `public/data/` |
| `make_map.py` | Optional: a single-file HTML map | `data/review/iron_inventory_map.html` |

Reviews are kept by site id, so they stay attached when the data is rebuilt. The review workbook is the older way of
checking sites. The website's reviews replace it.

### Columns in the CSV files

| Column | Meaning |
| --- | --- |
| `id` | `IND…` for outlines (ours), or the GEM asset ID for mines with no outline |
| `shape` | `outline` or `point` |
| `belt` | Which iron belt it is in; blank if none |
| `area_ha`, `lat`, `lon` | Area in hectares, and a point inside the outline |
| `iron_tag` | `0km`, `1km`, `2km` or `none`: the match described above. `gem mine` for points |
| `iron_mine`, `iron_mine_km` | The matched (or nearest) GEM iron mine and its distance |
| `iron_mine_lat`, `iron_mine_lon` | That iron mine's coordinates in GEM |
| `iron_mine_location` | `exact` or `approximate`, as GEM gives it |
| `iron_mine_status`, `iron_mine_id` | Its status and GEM asset ID |
| `checked_mineral` | Mineral typed in the review workbook; blank until checked |
| `nearest_outline_km` | For points only: distance to the nearest outline |
| `source_file`, `source_row` | The original file and row. For Maus this is the `fid` column; for GEM, the Excel row |

## Limits

- The outlines come from 2019 satellite images, so newer pits are missing.
- The three belts are simple boxes, so a few outlines inside them may have nothing to do with iron.
- The satellite background is from Esri and may be newer or older than the outlines.
