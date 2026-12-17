"""Does a second model help the first one? Checked on the validation images only, with saved models.

    python training/combine.py                          the three Prithvi models
    python training/combine.py --models full radar      Prithvi with the radar and height model

second opinion, per image    where the first model finds no mine in an image, take the other model's answer
second opinion, per pixel    a pixel is a mine if either model says so
average                      average the two models' confidence, then choose the cut-off as for a single model
highest                      take the more confident model at every pixel, then choose the cut-off
"""
import argparse
import json
import sys
from itertools import combinations, permutations
from pathlib import Path

import numpy as np
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
from data import load, load_extra  # noqa: E402
from train import AREA_CUTS, best_cut, load_model, predict, tile_f1  # noqa: E402

RUNS = Path(__file__).resolve().parent / "runs"
NAMES = {"frozen": "Frozen", "lora3": "LoRA", "full": "Full", "radar": "Radar"}
BEST = "full"  # the model to beat
SMALLEST = 6  # pixels: smaller pieces that only the second model marked are dropped


def answers(models, images, index):
    """Each saved model's confidence (0 to 255) on the validation images, kept on disk after the first time."""
    out = {}
    for m in models:
        tried = [p.parent for p in (RUNS / "tune" / "place").glob(f"{m}_lr*_s0/model.pt")]
        done = list((RUNS / "final" / "place").glob(f"{m}_lr*_s0"))
        folder = done[0] if done else max(tried, key=lambda f: json.loads((f / "result.json").read_text())["val_iou"])
        saved = folder / "val_prob.npy"
        if not saved.exists():
            net, about = load_model(folder / "model.pt")
            np.save(saved, predict(net.cuda(), load_extra() if m == "radar" else images, index, about["size"]))
            del net
        out[m] = np.load(saved)
    return out


def drop_small(extra):
    keep = np.zeros_like(extra)
    for i in np.flatnonzero(extra.any((1, 2))):
        lab, n = ndimage.label(extra[i])
        size = np.bincount(lab.ravel(), minlength=n + 1)
        size[0] = 0
        keep[i] = size[lab] >= SMALLEST
    return keep


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    a = argparse.ArgumentParser()
    a.add_argument("--models", nargs="+", choices=NAMES, default=["frozen", "lora3", "full"])
    models = a.parse_args().models
    images, masks, meta = load("place")
    val = np.flatnonzero(meta["split"] == "val")
    truth, block = masks[val].astype(bool), meta["block"][val]
    has_mine, ids = truth.any((1, 2)), np.unique(block)
    prob = answers(list(dict.fromkeys([*models, BEST])), images, val)
    rows = {}

    def add(name, said):
        c = np.stack([(said & truth).sum((1, 2)), (said & ~truth).sum((1, 2)), (~said & truth).sum((1, 2))], 1)
        area = said.mean((1, 2))
        cut = max(AREA_CUTS, key=lambda k: tile_f1(area, has_mine, k))
        tile = area >= cut
        rows[name] = (c, tile)
        return tile

    at = lambda p: p >= best_cut(p, truth)[0] * 255
    said = {m: at(p) for m, p in prob.items()}
    found = {m: add(f"{NAMES[m]} alone", said[m]) for m in prob}
    for a, b in permutations(models, 2):
        add(f"{NAMES[a]}, second opinion per image from {NAMES[b]}", np.where(found[a][:, None, None], said[a], said[b]))
    for a, b in combinations(models, 2):
        add(f"{NAMES[a]} or {NAMES[b]}, per pixel", said[a] | said[b])
        add(f"{NAMES[a]} or {NAMES[b]}, small pieces dropped", said[a] | drop_small(said[b] & ~said[a]))
        add(f"{NAMES[a]} + {NAMES[b]}, average", at(((prob[a].astype(np.uint16) + prob[b]) / 2).round().astype(np.uint8)))
        for w in (0.1, 0.2, 0.3, 0.4):
            add(f"{NAMES[a]} {1 - w:.0%} + {NAMES[b]} {w:.0%}", at(((1 - w) * prob[a].astype(np.float32) + w * prob[b]).round().astype(np.uint8)))
        add(f"{NAMES[a]} + {NAMES[b]}, highest", at(np.maximum(prob[a], prob[b])))
    if len(models) > 2:
        add("All, average", at(np.mean([p.astype(np.float32) for p in (prob[m] for m in models)], 0).round().astype(np.uint8)))

    per = lambda c: np.stack([c[block == i].sum(0) for i in ids])
    score = lambda c: c[..., 0] / np.maximum(1, c.sum(-1))
    g = np.random.default_rng(0).integers(0, len(ids), (10_000, len(ids)))
    full = per(rows["Full alone"][0])
    print(f"{len(val)} validation images in {len(ids)} areas, {has_mine.sum()} with a mine\n")
    print(f"{'':52s}  IoU  found%  right%  missed  false  |  against Full alone")
    for name, (c, tile) in rows.items():
        tp, fp, fn = c.sum(0)
        mine = per(c)
        gap = 100 * (score(mine[g].sum(1)) - score(full[g].sum(1)))
        print(f"{name:52s} {100 * score(c.sum(0)):5.2f}  {100 * tp / (tp + fn):5.1f}   {100 * tp / (tp + fp):5.1f}   {(~tile & has_mine).sum():4d}   {(tile & ~has_mine).sum():4d}"
              f"   |  {100 * (score(c.sum(0)) - score(full.sum(0))):+.2f}  ({np.percentile(gap, 2.5):+.2f} to {np.percentile(gap, 97.5):+.2f})")
    print("\nImages with a mine that the first model calls empty, and what the second one says there:")
    for a, b in permutations(models, 2):
        empty = ~found[a]
        print(f"  {NAMES[a]:6s} calls {empty.sum()} images empty, {(empty & has_mine).sum()} wrongly. {NAMES[b]:6s} rescues {(empty & has_mine & found[b]).sum()}, adds {(empty & ~has_mine & found[b]).sum()} false alarms")


if __name__ == "__main__":
    main()
