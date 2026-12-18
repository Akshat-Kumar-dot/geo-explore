"""Is fine-tuning better than frozen by more than luck? Reads the final runs and writes runs/summary.json.

The rule was fixed before any test score was seen: lora3 must beat "frozen" (the one with the full
decoder) on the split by place, with a 95% confidence interval above zero.

The interval resamples whole areas and seeds. Neighbouring pixels and tiles look alike, so treating
each one as separate evidence would make luck look like proof.
"""
import json
import sys
from itertools import groupby
from pathlib import Path

import numpy as np
from scipy.stats import binomtest

sys.path.insert(0, str(Path(__file__).resolve().parent))
from data import load  # noqa: E402

RUNS = Path(__file__).resolve().parent / "runs"
NAMES = {
    "frozen_simple": "Frozen, simple head", "frozen": "Frozen, full decoder", "last6": "Last 6 blocks",
    "lora": "LoRA in one go", "lora3": "LoRA in three stages", "full": "Full fine-tuning", "unet": "U-Net from scratch",
}
TUNED = ("last6", "lora", "lora3", "full")
DRAWS = 10_000


def read(split):
    """{method: {seed: (result, counts per tile, mine area per tile)}}"""
    out = {}
    for p in sorted((RUNS / "final" / split).glob("*/result.json")):
        r, z = json.loads(p.read_text()), np.load(p.parent / "test.npz")
        out.setdefault(r["method"], {})[r["seed"]] = (r, z["counts"], z["area"], z["index"])
    return out


def iou(c):
    return c[..., 0] / np.maximum(1, c.sum(-1))


def interval(a, b, blocks, rng):
    """95% interval for the IoU of a minus b. a and b: seeds x tiles x 3."""
    ids = np.unique(blocks)
    per = lambda m: np.stack([m[:, blocks == i].sum(1) for i in ids], 1)  # seeds x areas x 3
    a, b = per(a), per(b)
    gaps = np.empty(DRAWS)
    for k in range(DRAWS):
        s, g = rng.integers(0, a.shape[0], a.shape[0]), rng.integers(0, len(ids), len(ids))
        gaps[k] = (iou(a[s][:, g].sum(1)) - iou(b[s][:, g].sum(1))).mean()
    return np.percentile(gaps, [2.5, 97.5]), (gaps <= 0).mean()


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    summary = {}
    for split in ("place", "published"):
        runs = read(split)
        if not runs:
            continue
        _, masks, meta = load(split)
        rng = np.random.default_rng(0)
        print(f"\n=== {'Fair split, by place' if split == 'place' else 'Published split'} ===")
        table = {}
        for m in (m for m in NAMES if m in runs):
            v = np.array([r["test_iou"] for r, *_ in runs[m].values()]) * 100
            idx = next(iter(runs[m].values()))[3]
            truth = masks[idx].any((1, 2))
            said = np.stack([area >= r["area_cut"] for r, _, area, _ in runs[m].values()])
            tp, fp, fn = (said & truth).sum(1), (said & ~truth).sum(1), (~said & truth).sum(1)
            f1 = 200 * tp / (2 * tp + fp + fn)
            table[m] = {"seeds": len(v), "iou": v.mean(), "iou_sd": v.std(ddof=1) if len(v) > 1 else None, "tile_f1": f1.mean(),
                        "tile_accuracy": 100 * (said == truth).mean(), "lr": next(iter(runs[m].values()))[0]["lr"]}
            print(f"{NAMES[m]:22s} {len(v)} runs | mine IoU {v.mean():5.1f} ± {table[m]['iou_sd'] or 0:.1f} | mine or not: F1 {f1.mean():5.1f}, right {table[m]['tile_accuracy']:5.1f}%")
        summary[split] = {"table": table, "compare": {}}
        blocks = meta["block"][next(iter(next(iter(runs.values())).values()))[3]]
        print(f"({len(np.unique(blocks))} separate areas, {len(blocks)} tiles)")
        for base, m in [(b, m) for b in ("frozen", "frozen_simple", "unet") for m in TUNED]:
            if base not in runs or m not in runs:
                continue
            seeds = sorted(runs[base].keys() & runs[m].keys())
            stack = lambda k, i: np.stack([runs[k][s][i] for s in seeds])
            a, b = stack(m, 1), stack(base, 1)
            (lo, hi), p = interval(a, b, blocks, rng)
            gain = (iou(a.sum(1)) - iou(b.sum(1))).mean()
            # Mine or not: each model votes over its seeds, then McNemar's exact test on the tiles they disagree on.
            idx = runs[m][seeds[0]][3]
            truth = masks[idx].any((1, 2))
            vote = lambda k: np.mean([runs[k][s][2] >= runs[k][s][0]["area_cut"] for s in seeds], 0) > 0.5
            fixed, broken = int(((vote(m) == truth) & (vote(base) != truth)).sum()), int(((vote(m) != truth) & (vote(base) == truth)).sum())
            mc = binomtest(fixed, fixed + broken).pvalue if fixed + broken else 1.0
            summary[split]["compare"][f"{m} - {base}"] = {
                "seeds": len(seeds), "gain": 100 * gain, "low": 100 * lo, "high": 100 * hi, "share_of_draws_without_gain": p,
                "tiles_fixed": fixed, "tiles_broken": broken, "mcnemar_p": mc}
            print(f"{NAMES[m]:22s} vs {NAMES[base]:22s} {100 * gain:+5.1f} points, 95% interval {100 * lo:+.1f} to {100 * hi:+.1f}"
                  f" | tiles fixed {fixed}, broken {broken}, p={mc:.3f}" + ("  <- main claim" if (split, m, base) == ("place", "lora3", "frozen") else ""))
    (RUNS / "summary.json").write_text(json.dumps(summary, indent=1))


if __name__ == "__main__":
    main()
