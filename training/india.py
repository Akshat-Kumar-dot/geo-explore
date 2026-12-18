"""Do the models trained on gold mines in Ghana also mark iron mines in India?

    python training/india.py fetch      cut a Sentinel-2 image around each outline with an iron mine inside
    python training/india.py mark       run the saved models on them
    python training/india.py score      count what they found, and draw it
    python training/india.py compare    the same for models trained on Singhbhum, on the two belts they never saw

Train on India with: python training/train.py --method frozen --split india --lr 3e-4 --steps 1500 --final

There are only mines here, so a model that marks everything would look perfect. That is why the
land around the outlines is scored too: a useful model marks the mine and leaves the rest alone.
"""
import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "training"))
OUT = ROOT / "data" / "raw" / "india_s2"
RUNS = ROOT / "training" / "runs"
SEARCH = "https://earth-search.aws.element84.com/v1/search"
SEASON = "2019-11-01T00:00:00Z/2020-03-31T23:59:59Z"  # dry season, close to when the outlines were drawn
BANDS = ("blue", "green", "red", "nir08", "swir16", "swir22")  # B2, B3, B4, B8A, B11, B12
OFFSET, TILE, MARGIN = 1000, 128, 320  # OFFSET as in data.py. MARGIN in metres
BAD = (0, 1, 3, 8, 9, 10)  # no data, broken, cloud shadow, cloud, cloud, thin cloud
MODELS = {"frozen": "Frozen", "lora3": "LoRA", "full": "Full fine-tuning"}


def sites():
    f = json.loads((ROOT / "public/data/iron_belt_mines.geojson").read_text(encoding="utf-8"))["features"]
    return [x for x in f if x["properties"]["iron_tag"] == "0km" and x["geometry"]["type"] != "Point"]


def points(geometry):
    c = geometry["coordinates"]
    rings = c if geometry["type"] == "Polygon" else [r for p in c for r in p]
    return np.array([p[:2] for r in rings for p in r])


def search(box):
    body = {"collections": ["sentinel-2-c1-l2a"], "bbox": box, "datetime": SEASON, "limit": 100, "query": {"eo:cloud_cover": {"lt": 30}}}
    q = urllib.request.Request(SEARCH, json.dumps(body).encode(), {"Content-Type": "application/json", "User-Agent": "python"})
    found = json.load(urllib.request.urlopen(q, timeout=90))["features"]
    return sorted(found, key=lambda i: i["properties"]["eo:cloud_cover"])


def fetch_one(site):
    import rasterio
    from rasterio.warp import Resampling, transform_geom
    from rasterio.windows import Window, from_bounds
    name = site["properties"]["id"]
    if (OUT / f"{name}.npz").exists():
        return f"{name} already here"
    p = points(site["geometry"])
    best = None
    for item in search([*p.min(0), *p.max(0)])[:12]:
        href = {k: item["assets"][k]["href"] for k in (*BANDS, "scl")}
        with rasterio.open(href["blue"]) as d:
            crs, grid = d.crs, d.transform
            q = points(transform_geom("EPSG:4326", crs, site["geometry"]))
            w = from_bounds(*(q.min(0) - MARGIN), *(q.max(0) + MARGIN), grid)
            cols, rows = (int(np.ceil(s / TILE) * TILE) for s in (w.width, w.height))
            left = 2 * round((w.col_off + w.width / 2 - cols / 2) / 2)  # even, so that 20 m pixels line up
            top = 2 * round((w.row_off + w.height / 2 - rows / 2) / 2)
            if left < 0 or top < 0 or left + cols > d.width or top + rows > d.height:
                continue
        half = Window(left // 2, top // 2, cols // 2, rows // 2)
        with rasterio.open(href["scl"]) as d:
            bad = np.isin(d.read(1, window=half), BAD).mean()
        if best is None or bad < best[0]:
            best = (bad, item, href, crs, grid, left, top, cols, rows, half)
        if bad < 0.002:
            break
    if best is None:
        return f"{name} NO IMAGE"
    bad, item, href, crs, grid, left, top, cols, rows, half = best
    image = np.empty((6, rows, cols), np.int16)
    for i, b in enumerate(BANDS):
        with rasterio.open(href[b]) as d:
            fine = d.res[0] < 15
            image[i] = d.read(1, window=Window(left, top, cols, rows) if fine else half, out_shape=(rows, cols), resampling=Resampling.nearest)
    at = grid * grid.translation(left, top)
    np.savez_compressed(OUT / f"{name}.npz", image=np.maximum(image - OFFSET, 0), at=np.array(at)[:6], crs=str(crs), date=item["properties"]["datetime"][:10], bad=bad)
    return f"{name} {item['properties']['datetime'][:10]} {cols}x{rows} cloud {100 * bad:.1f}%"


def fetch():
    import rasterio
    OUT.mkdir(parents=True, exist_ok=True)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif", GDAL_HTTP_MAX_RETRY=4, GDAL_HTTP_RETRY_DELAY=2):
        pass

    def job(s):
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif", GDAL_HTTP_MAX_RETRY=4, GDAL_HTTP_RETRY_DELAY=2):
            try:
                return fetch_one(s)
            except Exception as e:
                return f"{s['properties']['id']} FAILED {type(e).__name__}: {str(e)[:120]}"
    with ThreadPoolExecutor(6) as pool:
        for n, line in enumerate(pool.map(job, sites()), 1):
            print(n, line, flush=True)


def every_outline():
    f = json.loads((ROOT / "public/data/india_mines.geojson").read_text(encoding="utf-8"))["features"]
    return [(x["geometry"], points(x["geometry"]).mean(0)) for x in f if x["geometry"]["type"] != "Point"]


def windows():
    """Every mine's image, the ground covered by any mapped outline, this mine's own outline, and where the image lies."""
    from rasterio.transform import Affine
    every = every_outline()
    for s in sites():
        d = np.load(OUT / f"{s['properties']['id']}.npz")
        at, crs = Affine(*d["at"]), str(d["crs"])
        own, _ = outlines(s, [], d["image"].shape[1:], crs, at)
        lon, lat = points(s["geometry"]).mean(0)
        from rasterio.features import rasterize
        from rasterio.warp import transform_geom
        near = [transform_geom("EPSG:4326", crs, g) for g, b in every if abs(b[0] - lon) < 0.3 and abs(b[1] - lat) < 0.3]
        any_mine = rasterize([(g, 1) for g in near], own.shape, transform=at).astype(bool) | own
        yield s, d["image"], any_mine, own, (crs, round(at.c / 10), round(-at.f / 10))


def cut_up(x):
    """(bands, rows, columns) to (tiles, bands, 128, 128)."""
    b, r, c = x.shape[0], x.shape[1] // TILE, x.shape[2] // TILE
    return x.reshape(b, r, TILE, c, TILE).transpose(1, 3, 0, 2, 4).reshape(r * c, b, TILE, TILE)


def training_tiles():
    """Singhbhum for training, some of its mines for validation, and the other two belts for the test.

    Images of neighbouring mines overlap, so mines that share ground always stay in the same part.
    """
    got = list(windows())
    box = [(w[4][0], w[4][1], w[4][2], w[4][1] + w[1].shape[2], w[4][2] + w[1].shape[1]) for w in got]
    group = list(range(len(got)))
    for i, p in enumerate(box):
        for j, q in enumerate(box[:i]):
            if p[0] == q[0] and p[1] < q[3] and q[1] < p[3] and p[2] < q[4] and q[2] < p[4]:
                group = [group[j] if g == group[i] else g for g in group]
    group = np.array(group)
    home = np.array([w[0]["properties"]["belt"] == "singhbhum_keonjhar" for w in got])
    part = np.where(home, "train", "test").astype("U5")
    # About 8 of the 47 mines, in whole groups, for choosing the best step and the cut-off.
    rng = np.random.default_rng(7)
    for g in rng.permutation(np.unique(group[home])):
        if (part == "val").sum() + (group == g).sum() <= 8:
            part[group == g] = "val"
    tiles = [cut_up(w[1]) for w in got]
    masks = [cut_up(w[2][None])[:, 0].astype(np.uint8) for w in got]
    n = [len(t) for t in tiles]
    return np.concatenate(tiles), np.concatenate(masks), {"split": np.repeat(part, n), "block": np.repeat(group, n), "site": np.repeat(np.arange(len(got)), n)}


def mark():
    from train import load_model, predict
    for m in MODELS:
        net, about = load_model(next((RUNS / "final" / "place").glob(f"{m}_lr*_s0")) / "model.pt")
        net.cuda()
        for s in sites():
            f = OUT / f"{s['properties']['id']}.npz"
            if not f.exists():
                continue
            x = np.load(f)["image"]
            r, c = x.shape[1] // TILE, x.shape[2] // TILE
            tiles = x.reshape(6, r, TILE, c, TILE).transpose(1, 3, 0, 2, 4).reshape(r * c, 6, TILE, TILE)
            p = predict(net, tiles, np.arange(r * c), about["size"])
            np.savez_compressed(OUT / f"{f.stem}_{m}.npz", prob=p.reshape(r, c, TILE, TILE).transpose(0, 2, 1, 3).reshape(r * TILE, c * TILE), cut=about["cut"])
        print(m, "done", flush=True)


def outlines(site, everything, shape, crs, at):
    """This mine, and the land that is at least 20 m away from every mapped outline."""
    from rasterio.features import rasterize
    from rasterio.warp import transform_geom
    from scipy import ndimage
    lon, lat = points(site["geometry"]).mean(0)
    near = [g for g, b in everything if abs(b[0] - lon) < 0.3 and abs(b[1] - lat) < 0.3]
    draw = lambda gs: rasterize([(transform_geom("EPSG:4326", crs, g), 1) for g in gs], shape, transform=at).astype(bool)
    return draw([site["geometry"]]), ~ndimage.binary_dilation(draw([*near, site["geometry"]]), np.ones((3, 3)), iterations=2)


def score():
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from rasterio.transform import Affine
    sys.stdout.reconfigure(encoding="utf-8")
    every = [x["geometry"] for x in json.loads((ROOT / "public/data/india_mines.geojson").read_text(encoding="utf-8"))["features"]]
    every = [(g, points(g).mean(0)) for g in every if g["type"] != "Point"]
    rows, kept = [], []
    for s in sites():
        f = OUT / f"{s['properties']['id']}.npz"
        if not f.exists():
            continue
        d = np.load(f)
        mine, land = outlines(s, every, d["image"].shape[1:], str(d["crs"]), Affine(*d["at"]))
        row = {"id": f.stem, "name": s["properties"]["iron_mine"], "belt": s["properties"]["belt"], "ha": s["properties"]["area_ha"],
               "location": s["properties"]["iron_mine_location"], "status": s["properties"]["iron_mine_status"], "date": str(d["date"]), "bad": float(d["bad"])}
        said = {}
        for m in MODELS:
            z = np.load(OUT / f"{f.stem}_{m}.npz")
            said[m] = z["prob"] >= z["cut"] * 255
            row[m], row[m + "_px"] = float(said[m][mine].mean()), (int((said[m] & mine).sum()), int(mine.sum()), int((said[m] & land).sum()), int(land.sum()))
        rows.append(row)
        kept.append((d["image"], mine, land, said))
    (RUNS / "india.json").write_text(json.dumps(rows, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"{len(rows)} mines\n{'':18s} found (10%+)  found (half+)  not at all (<1%)  mine area marked  other land marked")
    for m, name in MODELS.items():
        v, p = np.array([r[m] for r in rows]), np.array([r[m + "_px"] for r in rows]).sum(0)
        print(f"{name:18s} {(v >= 0.1).sum():6d}        {(v >= 0.5).sum():6d}         {(v < 0.01).sum():6d}            {100 * p[0] / p[1]:5.1f}%           {100 * p[2] / p[3]:5.1f}%")
        for b in sorted({r["belt"] for r in rows}):
            k = [r for r in rows if r["belt"] == b]
            q = np.array([r[m + "_px"] for r in k]).sum(0)
            print(f"   {b:24s} {sum(r[m] >= 0.1 for r in k)} of {len(k)} found, {100 * q[0] / q[1]:.0f}% of mine area, {100 * q[2] / q[3]:.1f}% of other land")

    pick = np.random.default_rng(0).choice(len(rows), 8, replace=False)
    fig, ax = plt.subplots(8, 2 + len(MODELS), figsize=(2.6 * (2 + len(MODELS)), 22))
    for r, i in enumerate(sorted(pick, key=lambda i: -rows[i]["full"])):
        image, mine, land, said = kept[i]
        photo = np.clip(image[[2, 1, 0]].transpose(1, 2, 0) / 2600, 0, 1) ** 0.8
        for c in (0, 1):
            ax[r, c].imshow(photo)
        ax[r, 1].contour(mine, [0.5], colors=["#ffeb00"], linewidths=1.3)
        ax[r, 0].set_ylabel(f"{rows[i]['id']}\n{rows[i]['belt'].split('_')[0]}", fontsize=9)
        for c, m in enumerate(MODELS, 2):
            g = np.repeat(photo.mean(2, keepdims=True), 3, 2) * 0.75
            for q, col in ((said[m] & mine, (0, 0.85, 1)), (said[m] & land, (1, 0.15, 0.85)), (said[m] & ~mine & ~land, (0.75, 0.75, 0.75)), (~said[m] & mine, (1, 0.92, 0))):
                g[q] = 0.25 * g[q] + 0.75 * np.array(col)
            ax[r, c].imshow(g)
            ax[r, c].set_xlabel(f"{100 * rows[i][m]:.0f}% of the mine marked", fontsize=9)
    for x in ax.flat:
        x.set_xticks([]), x.set_yticks([])
    for x, t in zip(ax[0], ["Satellite image", "Your outline", *MODELS.values()]):
        x.set_title(t, fontweight="bold")
    from matplotlib.patches import Patch
    fig.legend(handles=[Patch(color=c, label=t) for c, t in (((0, 0.85, 1), "Mine, marked"), ((1, 0.92, 0), "Mine, missed"), ((1, 0.15, 0.85), "Marked outside any outline"), ((0.75,) * 3, "Marked in or next to another outline"))],
               loc="lower center", ncol=4, frameon=False)
    fig.tight_layout(rect=(0, 0.02, 1, 1))
    fig.savefig(RUNS / "india_side_by_side.png", dpi=75)


def compare():
    """Scores the two unseen belts. Ground that lies in the images of several mines is counted once."""
    import torch
    from train import CUTS, load_model, predict
    sys.stdout.reconfigure(encoding="utf-8")
    images, masks, meta = training_tiles()
    got = list(windows())
    test, val = np.flatnonzero(meta["split"] == "test"), np.flatnonzero(meta["split"] == "val")
    runs = {f"{name}, trained on Ghana": next((RUNS / "final" / "place").glob(f"{m}_lr*_s0")) for m, name in MODELS.items()}
    runs |= {f"{name}, trained on Singhbhum": f for m, name in MODELS.items() for f in sorted((RUNS / "final" / "india").glob(f"{m}_lr*"))}
    said = {}
    for name, folder in runs.items():
        net, about = load_model(folder / "model.pt")
        said[name] = predict(net.cuda(), images, np.arange(len(images)), about["size"]) >= about["cut"] * 255
        del net
        torch.cuda.empty_cache()
    # A rule without any model: land with few plants is a mine. Its limit is chosen on the same validation mines.
    x = images.astype(np.float32)
    green = (x[:, 3] - x[:, 2]) / (x[:, 3] + x[:, 2] + 1)
    truth = masks.astype(bool)
    score = lambda s, i: (s[i] & truth[i]).sum() / max(1, (s[i] | truth[i]).sum())
    limit = max(np.arange(0.1, 0.6, 0.02), key=lambda g: score(green < g, val))
    said = {f"No model: bare land (greenness under {limit:.2f})": green < limit} | said

    rows = {}
    for name, s in said.items():
        seen, tp, fp, fn, tn, mines = {}, 0, 0, 0, 0, []
        for k, (site, image, any_mine, own, (crs, left, top)) in enumerate(got):
            if meta["split"][meta["site"] == k][0] != "test":
                continue
            r, c = image.shape[1] // TILE, image.shape[2] // TILE
            a = s[meta["site"] == k].reshape(r, c, TILE, TILE).transpose(0, 2, 1, 3).reshape(r * TILE, c * TILE)
            mines.append((site["properties"]["id"], site["properties"]["belt"], float(a[own].mean())))
            yy, xx = np.mgrid[top:top + a.shape[0], left:left + a.shape[1]]
            key = yy.astype(np.int64) * 10_000_000 + xx
            old = seen.setdefault(crs, np.empty(0, np.int64))
            new = ~np.isin(key, old)
            seen[crs] = np.concatenate([old, key[new]])
            tp += (a & any_mine & new).sum(); fp += (a & ~any_mine & new).sum(); fn += (~a & any_mine & new).sum(); tn += (~a & ~any_mine & new).sum()
        v = np.array([m[2] for m in mines])
        rows[name] = {"iou": float(tp / (tp + fp + fn)), "mine_found": float(tp / (tp + fn)), "marked_right": float(tp / max(1, tp + fp)), "other_land_marked": float(fp / (fp + tn)),
                      "found_10": int((v >= 0.1).sum()), "found_50": int((v >= 0.5).sum()), "mines": mines}
        q = rows[name]
        print(f"{name:48s} IoU {100 * q['iou']:5.1f} | mines found {q['found_10']:2d} of {len(v)}, half or more {q['found_50']:2d} | mine ground found {100 * q['mine_found']:5.1f}% | marks that are right {100 * q['marked_right']:5.1f}% | other land marked {100 * q['other_land_marked']:4.1f}%")
    (RUNS / "india_compare.json").write_text(json.dumps(rows, indent=1), encoding="utf-8")


if __name__ == "__main__":
    {"fetch": fetch, "mark": mark, "score": score, "compare": compare}[sys.argv[1]]()
