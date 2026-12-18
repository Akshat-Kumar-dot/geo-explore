"""Train one model once and save its scores.

    python training/train.py --method lora3 --split place --seed 0 --lr 3e-4 --final

--lr is the learning rate of the part being compared: Prithvi's encoder where it is tuned, and
the decoder for the frozen models and the U-Net. Test scores are written only with --final,
so learning rates are always chosen on the validation set.
"""
import argparse
import json
import math
import shutil
import sys
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F

sys.path.insert(0, str(Path(__file__).resolve().parent))
from data import load, load_extra  # noqa: E402
from model import DEPTH, LoRA, build  # noqa: E402

RUNS = Path(__file__).resolve().parent / "runs"
DECODER_LR = 1e-3
STAGE1 = 0.3            # share of the steps that lora3 spends on the decoder alone
STAGE2_DECODER_LR = 3e-4
LAYER_DECAY = 0.8       # for last6 and full: deeper blocks change more than early ones
BLENDS = (0.0, 0.25, 0.5, 0.75, 1.0)
CUTS = np.arange(0.2, 0.81, 0.05)
AREA_CUTS = (0.0005, 0.001, 0.0025, 0.005, 0.01, 0.02, 0.05)


def groups(net, method, lr):
    """Parameter groups as (parameters, learning rate, is_encoder)."""
    if method in ("frozen", "frozen_simple", "unet", "radar"):
        return [([p for p in net.parameters() if p.requires_grad], lr, False)]
    out = [(list(net.decoder.parameters()), DECODER_LR, False)]
    if method in ("lora", "lora3"):
        out.append(([p for p in net.encoder.parameters() if p.requires_grad], lr, True))
        return out
    for i, b in enumerate(net.encoder.blocks):
        ps = [p for p in b.parameters() if p.requires_grad]
        if ps:
            out.append((ps, lr * LAYER_DECAY ** (DEPTH - 1 - i), True))
    out.append(([p for p in net.encoder.norm.parameters() if p.requires_grad], lr, True))
    if method == "full":
        out.append(([net.encoder.cls_token, *net.encoder.patch.parameters()], lr * LAYER_DECAY ** DEPTH, True))
    return out


def optimiser(net, method, lr):
    gs = []
    for ps, rate, enc in groups(net, method, lr):
        for decay in (True, False):  # no weight decay on biases and normalisation
            sel = [p for p in ps if (p.ndim > 1) == decay]
            if sel:
                gs.append({"params": sel, "lr": rate, "base": rate, "enc": enc, "weight_decay": 0.05 if decay else 0.0})
    return torch.optim.AdamW(gs, betas=(0.9, 0.999), fused=True)


def ramp(step, start, end):
    """Warm up over the first tenth of a stage, then fall along a cosine to 1%."""
    n, i = end - start, step - start
    warm = max(1, n // 10)
    return (i + 1) / warm if i < warm else 0.01 + 0.99 * 0.5 * (1 + math.cos(math.pi * (i - warm) / max(1, n - warm)))


def rate(g, step, steps, staged):
    if not staged:
        return g["base"] * ramp(step, 0, steps)
    cut = int(STAGE1 * steps)
    if step < cut:
        return 0.0 if g["enc"] else DECODER_LR * ramp(step, 0, cut)
    return (g["base"] if g["enc"] else STAGE2_DECODER_LR) * ramp(step, cut, steps)


def logits_128(net, x, size):
    """Predict on the enlarged image, then come back to the size of the labels."""
    y = net(F.interpolate(x, (size, size), mode="bilinear", align_corners=False) if size != x.shape[-1] else x)
    return F.interpolate(y.float(), x.shape[-2:], mode="bilinear", align_corners=False, antialias=True)[:, 0]


def loss_fn(z, t):
    """Half cross-entropy, half Dice. Dice stops the model from calling everything 'not a mine'."""
    p = z.sigmoid()
    dice = 1 - (2 * (p * t).sum() + 1) / (p.sum() + t.sum() + 1)
    return 0.5 * F.binary_cross_entropy_with_logits(z, t) + 0.5 * dice


@torch.no_grad()
def predict(net, images, idx, size, bs=16):
    net.eval()
    torch.cuda.empty_cache()  # full fine-tuning leaves little room on an 8 GB card
    out = []
    for i in range(0, len(idx), bs):
        x = torch.from_numpy(images[idx[i:i + bs]]).cuda(non_blocking=True).float()
        with torch.autocast("cuda", torch.bfloat16):
            z = logits_128(net, x, size)
        out.append((z.sigmoid() * 255).round().byte().cpu())
    net.train()
    torch.cuda.empty_cache()
    return torch.cat(out).numpy()


def counts(prob, truth, cut):
    """True positive, false positive and false negative pixels of every tile."""
    p, t = prob >= cut * 255, truth.astype(bool)
    return np.stack([(p & t).sum((1, 2)), (p & ~t).sum((1, 2)), (~p & t).sum((1, 2))], 1)


def iou(c):
    tp, fp, fn = c.sum(0)
    return float(tp / max(1, tp + fp + fn))


def best_cut(prob, truth):
    scores = [iou(counts(prob, truth, c)) for c in CUTS]
    k = int(np.argmax(scores))
    return float(CUTS[k]), scores[k]


def tile_f1(area, has_mine, cut):
    said = area >= cut
    tp = (said & has_mine).sum()
    return 2 * tp / max(1, said.sum() + has_mine.sum())


def save_model(net, path, **about):
    """Keep only what was trained. The original Prithvi weights are already on disk."""
    state = {n: p.detach().cpu().clone() for n, p in net.named_parameters() if p.requires_grad}
    torch.save({"state": state, "about": about}, path)


def load_model(path):
    """Rebuild a saved model, ready to predict. Returns it with its settings, such as the cut-off for "mine"."""
    saved = torch.load(path, map_location="cpu", weights_only=True)
    net = build(saved["about"]["method"])
    wanted = {n for n, p in net.named_parameters() if p.requires_grad}
    assert wanted == set(saved["state"]), "The file does not match this model."
    net.load_state_dict(saved["state"], strict=False)
    for m in net.modules():
        if isinstance(m, LoRA):
            m.strength = saved["about"]["blend"]
    return net.eval(), saved["about"]


def score_test(net, images, masks, meta, size, cut, out):
    """The only place the test images are used."""
    te = np.flatnonzero(meta["split"] == "test")
    prob = predict(net, images, te, size)
    c = counts(prob, masks[te], cut)
    np.savez_compressed(out / "test.npz", index=te, counts=c, area=(prob >= cut * 255).mean((1, 2)))
    return {"test_iou": iou(c), "test_tiles": len(te)}


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--method", required=True)
    a.add_argument("--split", choices=("published", "place", "india"), required=True)
    a.add_argument("--seed", type=int, default=0)
    a.add_argument("--lr", type=float, required=True)
    a.add_argument("--steps", type=int, default=5000)
    a.add_argument("--size", type=int, default=224)
    a.add_argument("--batch", type=int, default=8)
    a.add_argument("--final", action="store_true")
    a = a.parse_args()

    name = f"{a.method}_lr{a.lr:g}_s{a.seed}" + (f"_px{a.size}" if a.size != 224 else "") + (f"_n{a.steps}" if a.steps != 5000 else "")
    out = RUNS / ("final" if a.final else "tune") / a.split / name
    if (out / "result.json").exists():
        print(f"{name}: already done")
        return
    out.mkdir(parents=True, exist_ok=True)

    torch.backends.cuda.matmul.allow_tf32 = True
    images, masks, meta = load(a.split)
    if a.method == "radar":
        images = load_extra()
    trial = RUNS / "tune" / a.split / name
    if a.final and (trial / "model.pt").exists() and (trial / "result.json").exists():
        # The same run was already trained while choosing the learning rate, so only the test is left.
        net, about = load_model(trial / "model.pt")
        result = json.loads((trial / "result.json").read_text()) | {"final": True, "reused": True}
        result |= score_test(net.cuda(), images, masks, meta, a.size, about["cut"], out)
        shutil.copy2(trial / "model.pt", out / "model.pt")
        (out / "result.json").write_text(json.dumps(result, indent=1))
        print(f"{name}: saved model reused, val IoU {result['val_iou']:.4f}, test IoU {result['test_iou']:.4f}", flush=True)
        return
    torch.manual_seed(a.seed)
    tr, va = np.flatnonzero(meta["split"] == "train"), np.flatnonzero(meta["split"] == "val")
    net = build(a.method).cuda().train()
    opt = optimiser(net, a.method, a.lr)
    params = [p for p in net.parameters() if p.requires_grad]
    # The order of tiles and flips depends on the seed only, so every method sees the same ones.
    rng = np.random.default_rng(1000 + a.seed)
    order = np.concatenate([rng.permutation(tr) for _ in range(math.ceil(a.steps * a.batch / len(tr)))])
    turns, flips = rng.integers(0, 4, a.steps), rng.random(a.steps) < 0.5
    staged, cut_step = a.method == "lora3", int(STAGE1 * a.steps)
    every = max(1, a.steps // 10)
    keep = lambda: {n: p.detach().cpu().clone() for n, p in net.named_parameters() if p.requires_grad}
    best, best_iou, start_state, log, t0 = None, -1.0, None, [], time.time()

    torch.cuda.reset_peak_memory_stats()
    for step in range(a.steps):
        idx = np.sort(order[step * a.batch:(step + 1) * a.batch])
        x = torch.from_numpy(images[idx]).cuda(non_blocking=True).float()
        t = torch.from_numpy(masks[idx]).cuda(non_blocking=True).float()
        x, t = torch.rot90(x, int(turns[step]), (2, 3)), torch.rot90(t, int(turns[step]), (1, 2))
        if flips[step]:
            x, t = x.flip(3), t.flip(2)
        for g in opt.param_groups:
            g["lr"] = rate(g, step, a.steps, staged)
        with torch.autocast("cuda", torch.bfloat16):
            z = logits_128(net, x, a.size)
        loss = loss_fn(z, t)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(params, 1.0)
        opt.step()
        opt.zero_grad(set_to_none=True)
        if staged and step + 1 == cut_step:
            start_state = keep()
        if (step + 1) % every == 0:
            score = iou(counts(predict(net, images, va, a.size), masks[va], 0.5))
            log.append({"step": step + 1, "loss": round(loss.item(), 4), "val_iou": round(score, 4), "minutes": round((time.time() - t0) / 60, 1)})
            print(f"{name} {log[-1]}", flush=True)
            if not math.isfinite(loss.item()):
                raise RuntimeError("The loss is no longer a number.")
            if score > best_iou and not (staged and step + 1 < cut_step):
                best_iou, best = score, keep()

    def restore(state):
        with torch.no_grad():
            for n, p in net.named_parameters():
                if n in state:
                    p.copy_(state[n])

    def blend(s):
        """Part of the way from the end of stage 1 (s=0) to the end of stage 2 (s=1)."""
        restore({n: v if ".down." in n or ".up." in n else torch.lerp(start_state[n], v, s) for n, v in best.items()})
        for m in net.modules():
            if isinstance(m, LoRA):
                m.strength = s

    restore(best)
    chosen, blends = 1.0, {}
    if staged:
        for s in BLENDS:
            blend(s)
            blends[s] = best_cut(predict(net, images, va, a.size), masks[va])[1]
        chosen = max(blends, key=blends.get)
        blend(chosen)
    prob = predict(net, images, va, a.size)
    cut, val_iou = best_cut(prob, masks[va])
    area, truth = (prob >= cut * 255).mean((1, 2)), masks[va].any((1, 2))
    area_cut = max(AREA_CUTS, key=lambda c: tile_f1(area, truth, c))
    save_model(net, out / "model.pt", method=a.method, split=a.split, seed=a.seed, lr=a.lr, size=a.size,
               blend=float(chosen), cut=float(cut), area_cut=float(area_cut), val_iou=float(val_iou))
    result = {
        **vars(a), "val_iou": val_iou, "cut": cut, "area_cut": area_cut, "blend": chosen, "blends": blends,
        "trained_millions": round(sum(p.numel() for p in params) / 1e6, 2),
        "peak_gb": round(torch.cuda.max_memory_reserved() / 2 ** 30, 2),
        "minutes": round((time.time() - t0) / 60, 1), "log": log,
    }
    if a.final:
        result |= score_test(net, images, masks, meta, a.size, cut, out)
    (out / "result.json").write_text(json.dumps(result, indent=1))
    print(f"{name}: val IoU {val_iou:.4f}" + (f", test IoU {result['test_iou']:.4f}" if a.final else "") + f", {result['minutes']} min, {result['peak_gb']} GB", flush=True)


if __name__ == "__main__":
    main()
