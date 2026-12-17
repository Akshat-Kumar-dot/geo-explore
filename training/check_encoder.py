"""Prove that model.Encoder gives the same output as IBM and NASA's own Prithvi code.

    python training/check_encoder.py

Needs data/raw/prithvi/prithvi_mae.py and the weights from the Prithvi page on Hugging Face.
"""
import importlib.util
import json
import sys
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from model import WEIGHTS, Encoder  # noqa: E402

spec = importlib.util.spec_from_file_location("prithvi_official", WEIGHTS.parent / "prithvi_mae.py")
official = importlib.util.module_from_spec(spec)
spec.loader.exec_module(official)

cfg = json.loads((WEIGHTS.parent / "config.json").read_text())["pretrained_cfg"] | {"num_frames": 1}
theirs = official.PrithviMAE(**cfg).eval()
state = torch.load(WEIGHTS, map_location="cpu", weights_only=True)
for k in [k for k in state if "pos_embed" in k]:  # fixed values that depend on the number of dates
    del state[k]
missing = theirs.load_state_dict(state, strict=False)
assert not missing.unexpected_keys and all("pos_embed" in k for k in missing.missing_keys), missing

ours = Encoder().eval()
torch.manual_seed(0)
with torch.no_grad():
    for size in (224, 448):
        x = torch.randn(2, 6, size, size)
        a = [theirs.encoder.forward_features(x)[i][:, 1:] for i in (5, 11, 17, 23)]
        b = [f.flatten(2).transpose(1, 2) for f in ours(x)]
        gap = max((p - q).abs().max().item() / p.abs().max().item() for p, q in zip(a, b))
        print(f"{size} px: largest difference {gap:.1e} of the signal", "OK" if gap < 1e-4 else "DIFFERENT")
        assert gap < 1e-4
