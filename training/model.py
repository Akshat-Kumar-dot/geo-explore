"""Prithvi-EO-2.0-300M encoder, the ways of tuning it, and the decoders compared in the study.

The encoder is a compact rewrite of the official one, which loads the official weights.
check_encoder.py proves that both give the same output.
"""
from pathlib import Path

import torch
import torch.nn as nn
import torch.nn.functional as F

ROOT = Path(__file__).resolve().parent.parent
WEIGHTS = ROOT / "data" / "raw" / "prithvi" / "Prithvi_EO_V2_300M.pt"
DIM, HEADS, DEPTH, PATCH = 1024, 16, 24, 16
TAPS = (5, 11, 17, 23)  # blocks 6, 12, 18 and 24 feed the decoder

# Surface reflectance x 10,000, in Prithvi's band order: B2, B3, B4, B8A, B11, B12.
MEAN = torch.tensor([1087.0, 1342.0, 1433.0, 2734.0, 1958.0, 1363.0]).view(1, 6, 1, 1)
STD = torch.tensor([2248.0, 2179.0, 2178.0, 1850.0, 1242.0, 1049.0]).view(1, 6, 1, 1)


class LoRA(nn.Module):
    """A frozen linear layer plus a small trainable correction that starts at zero.

    `strength` scales the correction: 0 is the original Prithvi, 1 is fully tuned.
    """

    def __init__(self, base: nn.Linear, rank: int = 8, alpha: int = 16, dropout: float = 0.05):
        super().__init__()
        self.base, self.scale, self.strength = base, alpha / rank, 1.0
        self.down = nn.Linear(base.in_features, rank, bias=False)
        self.up = nn.Linear(rank, base.out_features, bias=False)
        self.drop = nn.Dropout(dropout)
        nn.init.kaiming_uniform_(self.down.weight, a=5 ** 0.5)
        nn.init.zeros_(self.up.weight)

    def forward(self, x):
        return self.base(x) + self.strength * self.scale * self.up(self.down(self.drop(x)))


class Attention(nn.Module):
    def __init__(self):
        super().__init__()
        self.qkv, self.proj = nn.Linear(DIM, 3 * DIM), nn.Linear(DIM, DIM)

    def forward(self, x):
        b, n, _ = x.shape
        q, k, v = self.qkv(x).reshape(b, n, 3, HEADS, DIM // HEADS).permute(2, 0, 3, 1, 4)
        return self.proj(F.scaled_dot_product_attention(q, k, v).transpose(1, 2).reshape(b, n, DIM))


class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.norm1, self.attn, self.norm2 = nn.LayerNorm(DIM), Attention(), nn.LayerNorm(DIM)
        self.mlp = nn.ModuleDict({"fc1": nn.Linear(DIM, 4 * DIM), "fc2": nn.Linear(4 * DIM, DIM)})

    def forward(self, x):
        x = x + self.attn(self.norm1(x))
        return x + self.mlp["fc2"](F.gelu(self.mlp["fc1"](self.norm2(x))))


class Encoder(nn.Module):
    """One image, six bands. Returns a feature map from each of the four tapped blocks."""

    def __init__(self, pretrained: bool = True):
        super().__init__()
        self.patch = nn.Conv2d(6, DIM, PATCH, PATCH)
        self.cls_token = nn.Parameter(torch.zeros(1, 1, DIM))
        self.register_buffer("pos", torch.zeros(1, 197, DIM))
        self.blocks, self.norm = nn.ModuleList(Block() for _ in range(DEPTH)), nn.LayerNorm(DIM)
        if pretrained:
            self.load_official()

    def load_official(self):
        full = torch.load(WEIGHTS, map_location="cpu", weights_only=True)
        sd = {k.removeprefix("encoder."): v for k, v in full.items() if k.startswith("encoder.")}
        sd["patch.weight"] = sd.pop("patch_embed.proj.weight").squeeze(2)  # its time size is 1
        sd["patch.bias"] = sd.pop("patch_embed.proj.bias")
        sd["pos"] = sd.pop("pos_embed")[:, :197]  # the class token and the first time step
        self.load_state_dict(sd, strict=True)

    def position(self, h: int, w: int):
        if (h, w) == (14, 14):
            return self.pos
        grid = self.pos[:, 1:].reshape(1, 14, 14, DIM).permute(0, 3, 1, 2)
        grid = F.interpolate(grid, (h, w), mode="bicubic", align_corners=True)
        return torch.cat([self.pos[:, :1], grid.flatten(2).transpose(1, 2)], 1)

    def forward(self, x):
        x = self.patch(x)
        h, w = x.shape[-2:]
        pos = self.position(h, w)
        x = torch.cat([(self.cls_token + pos[:, :1]).expand(x.shape[0], -1, -1),
                       x.flatten(2).transpose(1, 2) + pos[:, 1:]], 1)
        out = []
        for i, block in enumerate(self.blocks):
            x = block(x)
            if i in TAPS:
                y = self.norm(x) if i == DEPTH - 1 else x
                out.append(y[:, 1:].transpose(1, 2).reshape(x.shape[0], DIM, h, w))
        return out


def conv(i: int, o: int) -> nn.Sequential:
    return nn.Sequential(nn.Conv2d(i, o, 3, padding=1, bias=False), nn.GroupNorm(8, o), nn.GELU())


class SimpleHead(nn.Module):
    """The usual weak baseline: two small layers on the last feature map, then plain enlarging."""

    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(nn.Conv2d(DIM, 256, 1), nn.GroupNorm(8, 256), nn.GELU(), nn.Conv2d(256, 1, 1))

    def forward(self, feats, x):
        return F.interpolate(self.net(feats[-1]), x.shape[-2:], mode="bilinear", align_corners=False)


class FullDecoder(nn.Module):
    """U-Net style decoder on four depths of Prithvi, plus a branch that sees the full-size image.

    Prithvi reads 16 x 16 pixel patches, so the branch is where sharp mine edges come from.
    """

    def __init__(self):
        super().__init__()
        self.take = nn.ModuleList(nn.Sequential(nn.Conv2d(DIM, 128, 1, bias=False), nn.GroupNorm(8, 128), nn.GELU()) for _ in TAPS)
        self.full_size = conv(6, 32)                                     # full size
        self.down2 = nn.Sequential(nn.MaxPool2d(2), conv(32, 48))    # 1/2
        self.down4 = nn.Sequential(nn.MaxPool2d(2), conv(48, 64))  # 1/4
        self.mix16 = nn.Sequential(conv(4 * 128, 192), conv(192, 192))
        self.mix8 = conv(192, 128)
        self.mix4 = nn.Sequential(conv(128 + 64, 96), conv(96, 96))
        self.mix2 = conv(96 + 48, 64)
        self.mix1 = conv(64 + 32, 32)
        self.out = nn.Conv2d(32, 1, 1)

    def forward(self, feats, x):
        up = lambda t: F.interpolate(t, scale_factor=2, mode="bilinear", align_corners=False)
        f1 = self.full_size(x)
        f2 = self.down2(f1)
        f4 = self.down4(f2)
        y = self.mix16(torch.cat([t(f) for t, f in zip(self.take, feats)], 1))
        y = self.mix8(up(y))
        y = self.mix4(torch.cat([up(y), f4], 1))
        y = self.mix2(torch.cat([up(y), f2], 1))
        return self.out(self.mix1(torch.cat([up(y), f1], 1)))


class UNet(nn.Module):
    """A plain U-Net trained from scratch: the check on whether Prithvi is worth using at all."""

    def __init__(self, bands: int = 6, width: int = 48):
        super().__init__()
        c = [width * 2 ** i for i in range(5)]
        two = lambda i, o: nn.Sequential(conv(i, o), conv(o, o))
        self.down = nn.ModuleList([two(bands, c[0]), *[two(c[i], c[i + 1]) for i in range(4)]])
        self.up = nn.ModuleList(two(c[i + 1] + c[i], c[i]) for i in reversed(range(4)))
        self.out = nn.Conv2d(c[0], 1, 1)

    def forward(self, x):
        skips = []
        for i, d in enumerate(self.down):
            x = d(x if i == 0 else F.max_pool2d(x, 2))
            skips.append(x)
        skips.pop()
        for u in self.up:
            x = u(torch.cat([F.interpolate(x, scale_factor=2, mode="bilinear", align_corners=False), skips.pop()], 1))
        return self.out(x)


class MineNet(nn.Module):
    """Prithvi plus a decoder.

    tune: "frozen", "last6", "lora" or "full", which says what may change inside Prithvi.
    """

    def __init__(self, tune: str, head: str = "full", pretrained: bool = True):
        super().__init__()
        self.tune = tune
        self.encoder = Encoder(pretrained)
        self.decoder = FullDecoder() if head == "full" else SimpleHead()
        self.register_buffer("mean", MEAN, persistent=False)
        self.register_buffer("std", STD, persistent=False)
        for p in self.encoder.parameters():
            p.requires_grad = tune == "full"
        if tune == "last6":
            for p in [*self.encoder.blocks[-6:].parameters(), *self.encoder.norm.parameters()]:
                p.requires_grad = True
        if tune == "lora":
            for b in self.encoder.blocks:
                b.attn.qkv = LoRA(b.attn.qkv)

    def forward(self, x):
        x = (x - self.mean) / self.std
        with torch.set_grad_enabled(torch.is_grad_enabled() and any(p.requires_grad for p in self.encoder.parameters())):
            feats = self.encoder(x)
        return self.decoder(feats, x)

    def set_strength(self, s: float):
        for m in self.modules():
            if isinstance(m, LoRA):
                m.strength = s


class UNetModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.decoder = UNet()
        self.register_buffer("mean", MEAN, persistent=False)
        self.register_buffer("std", STD, persistent=False)

    def forward(self, x):
        return self.decoder((x - self.mean) / self.std)


class RadarModel(nn.Module):
    """Sees only radar and height, never the normal image, so that it makes different mistakes from Prithvi."""

    def __init__(self):
        super().__init__()
        self.decoder = UNet(bands=4)

    def forward(self, x):
        return self.decoder(x)


def build(method: str) -> nn.Module:
    return {
        "frozen_simple": lambda: MineNet("frozen", "simple"),
        "frozen": lambda: MineNet("frozen"),
        "last6": lambda: MineNet("last6"),
        "lora": lambda: MineNet("lora"),
        "lora3": lambda: MineNet("lora"),  # same parts as lora; train.py trains it in stages
        "full": lambda: MineNet("full"),
        "unet": UNetModel,
        "radar": RadarModel,
    }[method]()
