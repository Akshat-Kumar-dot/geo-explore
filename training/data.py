"""SmallMinesDS, prepared for Prithvi, with two ways of splitting it.

    python training/data.py      reads the zip once, saves a fast copy and prints the splits

published   the split from the paper. 70% of its test patches show a place that is also in the
            training data, from the other year.
place       whole areas of about 8 x 8 km go to training, validation or test. Both years of a place stay
            together, so the test shows places the model has never seen.
"""
import csv
import io
import sys
import zipfile
from pathlib import Path

import numpy as np

FOLDER = Path(__file__).resolve().parent.parent / "data" / "raw" / "smallminesds"
FAST = FOLDER / "prepared"
BANDS = (0, 1, 2, 7, 8, 9)  # B2, B3, B4, B8A, B11, B12: the six Prithvi knows
OFFSET = 1000   # added to Sentinel-2 products since 2022. The darkest forest shows it is still in here
AREA = 6        # tiles along one side of an area (1.28 km each)
SHARE = {"test": 0.30, "val": 0.15}


def prepare():
    import rasterio
    z = zipfile.ZipFile(FOLDER / "SmallMinesDS.zip")
    published = {}
    for y in (2016, 2022):
        for r in csv.DictReader(io.StringIO((FOLDER / f"train_test_splits_{y}.csv").read_text(encoding="utf-8-sig"))):
            published[r["patch_name"]] = r["split"]
    names = sorted(n for n in z.namelist() if "/IMAGE/IMG_" in n and n.endswith(".tif"))
    images = np.empty((len(names), 6, 128, 128), np.int16)
    masks = np.empty((len(names), 128, 128), np.uint8)
    rows = []
    for i, n in enumerate(names):
        tile, year = n.removesuffix(".tif").split("_")[-2:]
        with rasterio.MemoryFile(z.read(n)) as f, f.open() as d:
            raw, at = d.read([b + 1 for b in BANDS]), d.transform
        mask_name = f"MASK_GH_{tile}_{year}.tif"
        with rasterio.MemoryFile(z.read(n.replace("/IMAGE/", "/MASK/").replace("IMG_", "MASK_"))) as f, f.open() as d:
            m = d.read(1)
            assert d.transform == at, f"{n}: the mask is not in the same place as the image"
        assert raw.shape == (6, 128, 128) and set(np.unique(m)) <= {0, 1}, n
        images[i], masks[i] = np.clip(raw.round(), 0, 20000), m
        split = published.get(mask_name) or published[f"MASK_{tile}_{year}.tif"]
        rows.append((int(tile), int(year), round(at.c), round(at.f), split))
    meta = np.array(rows, dtype=[("tile", "i4"), ("year", "i4"), ("x", "i4"), ("y", "i4"), ("published", "U5")])
    FAST.mkdir(exist_ok=True)
    np.save(FAST / "images.npy", images)
    np.save(FAST / "masks.npy", masks)
    np.save(FAST / "meta.npy", meta)


def prepare_extra():
    """Radar (VV and VH), height compared with the middle of the tile, and slope. All roughly between -3 and 3."""
    import rasterio
    z = zipfile.ZipFile(FOLDER / "SmallMinesDS.zip")
    meta = np.load(FAST / "meta.npy")
    names = sorted(n for n in z.namelist() if "/IMAGE/IMG_" in n and n.endswith(".tif"))
    out = np.empty((len(names), 4, 128, 128), np.float16)
    for i, n in enumerate(names):
        tile, year = n.removesuffix(".tif").split("_")[-2:]
        assert (int(tile), int(year)) == (meta["tile"][i], meta["year"][i]), n
        with rasterio.MemoryFile(z.read(n)) as f, f.open() as d:
            vv, vh, height = d.read([11, 12, 13])
        if year == "2022":  # stored as plain power here, but in decibels for 2016
            vv, vh = (10 * np.log10(np.maximum(b, 1e-5)) for b in (vv, vh))
        down, across = np.gradient(height, 10.0)
        out[i] = np.clip([(vv + 7.4) / 1.7, (vh + 13.2) / 1.7, (height - np.median(height)) / 20, np.hypot(down, across) / 0.15 - 1], -8, 8)
    np.save(FAST / "extra.npy", out)


def load_extra():
    """Radar and height for the same tiles, in the same order as load()."""
    if not (FAST / "extra.npy").exists():
        prepare_extra()
    return np.load(FAST / "extra.npy")


def areas(meta):
    """The number of the 6 x 6 tile area each tile lies in."""
    col = (meta["x"] - meta["x"].min()) // (1280 * AREA)
    row = (meta["y"].max() - meta["y"]) // (1280 * AREA)
    return np.unique(row * 1000 + col, return_inverse=True)[1]


def split_by_area(meta, mined):
    """Deal areas out so that each part has its share of tiles and a similar share of mining."""
    block = areas(meta)
    ids = np.unique(block)
    size, mine = np.bincount(block), np.bincount(block, weights=mined)
    rng, best, best_gap = np.random.default_rng(7), None, 9e9
    for _ in range(4000):
        order, part, at = rng.permutation(ids), np.full(len(ids), "train", "U5"), 0
        for name, share in SHARE.items():
            got = 0
            while got < share * len(meta):
                part[order[at]], got, at = name, got + size[order[at]], at + 1
        gap = sum(abs(mine[part == p].sum() / size[part == p].sum() / (mine.sum() / size.sum()) - 1)
                  + abs(size[part == p].sum() / len(meta) - s) for p, s in {**SHARE, "train": 0.55}.items())
        if gap < best_gap:
            best, best_gap = part, gap
    return best[block], block


def load(split):
    """Images with the offset removed, masks, and for each tile its part ("train", "val" or "test") and area."""
    if split == "india":
        from india import training_tiles
        return training_tiles()
    if not (FAST / "meta.npy").exists():
        prepare()
    images, masks, meta = np.load(FAST / "images.npy"), np.load(FAST / "masks.npy"), np.load(FAST / "meta.npy")
    images = np.maximum(images - OFFSET, 0)
    part, block = split_by_area(meta, masks.mean((1, 2)))
    if split == "published":
        part = np.where(meta["published"] == "test", "test", "train").astype("U5")
        # Validation is taken from the training places, with both years together.
        train_tiles = np.unique(meta["tile"][part == "train"])
        held = np.random.default_rng(7).permutation(train_tiles)[: round(0.12 * len(train_tiles))]
        part[(part == "train") & np.isin(meta["tile"], held)] = "val"
    return images, masks, {"split": part, "block": block, "tile": meta["tile"], "year": meta["year"], "x": meta["x"], "y": meta["y"]}


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    for s in ("place", "published"):
        images, masks, m = load(s)
        print(f"\n{s}: {len(images)} tiles in {len(np.unique(m['block']))} areas")
        train = set(m["tile"][m["split"] == "train"])
        for p in ("train", "val", "test"):
            k = m["split"] == p
            seen = np.mean([t in train for t in m["tile"][k]]) if p != "train" else None
            print(f"  {p:5s} {k.sum():5d} tiles, {len(np.unique(m['block'][k])):3d} areas, {100 * masks[k].mean():.1f}% mine pixels, "
                  f"{100 * (~masks[k].any((1, 2))).mean():.0f}% of tiles with no mine" + (f", {100 * seen:.0f}% of places also in training" if seen is not None else ""))
