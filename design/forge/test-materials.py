"""Soát gán vật liệu: tô da=xanh lá, tóc=xanh dương, áo=tím → build/<giới>-mat.png"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).parent
mats = json.loads((ROOT / "materials.json").read_text(encoding="utf-8"))
data = np.load(ROOT / "build" / "frames.npy", allow_pickle=True).item()
TEST = {"skin": (40, 200, 60), "hair": (40, 80, 230), "shirt": (170, 60, 200)}
for who, (pal, frames) in data.items():
    pal = pal.copy()
    for mat, idxs in mats[who].items():
        for i in idxs:
            pal[i] = TEST[mat]
    fh, fw = frames.shape[1:]
    im = np.full((fh, fw * len(frames), 3), 225, np.uint8)
    for j, f in enumerate(frames):
        sub = im[:, j * fw:(j + 1) * fw]
        sub[f >= 0] = pal[f[f >= 0]]
    Image.fromarray(im).resize((im.shape[1] * 3, fh * 3), Image.NEAREST).save(ROOT / "build" / f"{who}-mat.png")
