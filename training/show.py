"""Draw what the saved models mark on the same test images, next to the real mines.

    python training/show.py                     frozen and lora3, on the processor
    python training/show.py --models frozen lora3 full --device cuda

Most rows are drawn at random so the picture is not a pick of the best ones. The last two are the
images where the first two models differ most in each direction.
"""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from data import load  # noqa: E402

RUNS = Path(__file__).resolve().parent / "runs"
NAMES = {"frozen": "Frozen", "lora3": "LoRA, three stages", "full": "Full fine-tuning", "frozen_simple": "Frozen, simple head",
         "last6": "Last 6 blocks", "lora": "LoRA in one go", "unet": "U-Net"}
RIGHT, FALSE, MISSED = (0, 0.85, 1), (1, 0.15, 0.85), (1, 0.92, 0)


def iou(c):
    return c[..., 0] / np.maximum(1, c.sum(-1))


def paint(ax, photo, said, truth):
    grey = np.repeat(photo.mean(2, keepdims=True), 3, 2) * 0.75
    for where, colour in ((said & truth, RIGHT), (said & ~truth, FALSE), (~said & truth, MISSED)):
        grey[where] = 0.25 * grey[where] + 0.75 * np.array(colour)
    ax.imshow(grey)


def mark(model_file, work, device):
    """Runs on its own, because PyTorch and the drawing library cannot share one program here."""
    import torch
    from train import load_model, logits_128
    net, about = load_model(model_file)
    net.to(device)
    with torch.no_grad():
        z = [logits_128(net, torch.from_numpy(x[None]).float().to(device), about["size"])[0].sigmoid().cpu().numpy()
             for x in np.load(work / "images.npy")]
    np.save(work / "said.npy", np.stack(z) >= about["cut"])


def main():
    if sys.argv[1:2] == ["--mark"]:
        return mark(sys.argv[2], Path(sys.argv[3]), sys.argv[4])
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.patches import Patch
    a = argparse.ArgumentParser()
    a.add_argument("--models", nargs="+", default=["frozen", "lora3"])
    a.add_argument("--device", default="cpu")
    a.add_argument("--random", type=int, default=5, help="random images that have a mine")
    a = a.parse_args()
    images, masks, _ = load("place")
    folders = [next((RUNS / "final" / "place").glob(f"{m}_lr*_s0")) for m in a.models]
    saved = [np.load(f / "test.npz") for f in folders]
    index, counts = saved[0]["index"], [s["counts"] for s in saved]
    share = masks[index].mean((1, 2))
    rng = np.random.default_rng(0)
    rows = [(i, "random") for i in rng.choice(np.flatnonzero(share > 0.01), a.random, replace=False)]
    rows.append((rng.choice(np.flatnonzero(share == 0)), "random, no mine"))
    gap = np.where(share > 0.03, iou(counts[1]) - iou(counts[0]), 0)
    rows += [(int(gap.argmax()), f"{NAMES[a.models[1]]} better"), (int(gap.argmin()), f"{NAMES[a.models[0]]} better")]
    picks = index[[i for i, _ in rows]]

    said = []
    with tempfile.TemporaryDirectory() as work:
        np.save(Path(work) / "images.npy", images[picks])
        for f in folders:
            subprocess.run([sys.executable, "-I", __file__, "--mark", str(f / "model.pt"), work, a.device], check=True)
            said.append(np.load(Path(work) / "said.npy"))

    cols = 2 + len(a.models)
    fig, ax = plt.subplots(len(rows), cols, figsize=(2.6 * cols, 2.75 * len(rows)), squeeze=False)
    for r, (p, (_, why)) in enumerate(zip(picks, rows)):
        photo = np.clip(images[p][[2, 1, 0]].transpose(1, 2, 0) / 2600, 0, 1) ** 0.8
        truth = masks[p].astype(bool)
        ax[r, 0].imshow(photo)
        ax[r, 0].set_ylabel(why, fontsize=10)
        ax[r, 1].imshow(photo)
        if truth.any():
            ax[r, 1].contour(truth, [0.5], colors=[MISSED], linewidths=1.3)
        for k, s in enumerate(said):
            paint(ax[r, 2 + k], photo, s[r], truth)
            tp, either = (s[r] & truth).sum(), (s[r] | truth).sum()
            note = f"IoU {100 * tp / either:.0f}" if truth.any() else ("nothing marked: right" if not s[r].any() else f"{s[r].sum()} pixels marked: wrong")
            ax[r, 2 + k].set_xlabel(note, fontsize=10)
            print(f"{why:28s} {NAMES[a.models[k]]:20s} {note}")
    for x in ax.flat:
        x.set_xticks([]), x.set_yticks([])
    for x, t in zip(ax[0], ["Satellite image", "Real mines", *[NAMES[m] for m in a.models]]):
        x.set_title(t, fontsize=12, fontweight="bold")
    fig.legend(handles=[Patch(color=RIGHT, label="Right"), Patch(color=FALSE, label="False alarm"), Patch(color=MISSED, label="Missed")],
               loc="lower center", ncol=3, frameon=False, fontsize=11)
    fig.tight_layout(rect=(0, 0.02, 1, 1))
    out = RUNS / f"side_by_side_{'_'.join(a.models)}.png"
    fig.savefig(out, dpi=90)
    print("Saved", out.relative_to(RUNS.parent.parent))


if __name__ == "__main__":
    main()
