"""Soát ghép lớp v9: thân (đồ) + đầu (tóc) có nhuộm → build/compose-<giới>.png
python design/forge/test-compose.py <male|female> <đồ,...> <tóc,...>"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).parent
A = ROOT.parent.parent / "src/art/assets"
FW, FH, NP, NH = 64, 72, 13, 10
SKIN, HAIR, SHIRT = (0xB9, 0x7B, 0x4F), (0xD9, 0xA8, 0x46), (0x4F, 0x6B, 0xD8)


def dye(a):
    a = a.astype(float); o = a.copy()
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    for m, v, t in (((g == 0) & (r == b) & (r > 0), r, SKIN), ((r == 0) & (g == b) & (g > 0), g, HAIR),
                    ((r == 0) & (b == 0) & (g > 0), g, SHIRT)):
        for ch in range(3):
            o[..., ch] = np.where(m, np.clip(max(t[ch], 34) * v / 160, 0, 255), o[..., ch])
    return o.astype(np.uint8)


who, outfits, hairs = sys.argv[1], [int(x) for x in sys.argv[2].split(",")], [int(x) for x in sys.argv[3].split(",")]
gy = 0 if who == "male" else FH
body = np.asarray(Image.open(A / "body-v9.png"))[gy:gy + FH]
head = np.asarray(Image.open(A / "head-v9.png"))[gy:gy + FH]
rows = []
for o, h in zip(outfits, hairs):
    row = np.zeros((FH, FW * NP, 4), np.uint8); row[...] = (200, 190, 220, 255)
    for p in range(NP):
        cell = row[:, p * FW:(p + 1) * FW]
        hd = head[:, (h * 2 + (1 if p >= 8 else 0)) * FW:(h * 2 + (1 if p >= 8 else 0) + 1) * FW]
        split = 30 if who == "male" else 29          # = HEAD_SPLIT charsheet.js
        lower, upper = hd.copy(), hd.copy()
        lower[:split, :, 3] = 0; upper[split:, :, 3] = 0
        # tóc dưới cằm SAU thân, đầu trên cằm đè lên thân
        for layer in (lower, body[:, (o * NP + p) * FW:(o * NP + p + 1) * FW], upper):
            m = layer[..., 3] > 0
            cell[m] = dye(layer)[m]
    rows.append(row)
im = Image.fromarray(np.concatenate(rows, 0))
im.resize((im.width * 3, im.height * 3), Image.NEAREST).save(ROOT / "build" / f"compose-{who}.png")
