"""Bước 2: build/frames.npy + materials.json → src/art/assets/char-sheet.png

Sheet 640×144: 10 tư thế × khung 64×72, hàng 0 nam / hàng 1 nữ.
Vật liệu nhuộm được mã hoá thành màu cờ MANG ĐỘ SÁNG v (runtime: màu = tông chọn × v/160):
  da  (v, 0, v) · tóc (0, v, v) · áo (0, v, 0)
Mọi pixel cố định (viền, cà vạt, quần, váy, giày, miệng) bị đẩy kênh 0 → 1 để không trùng cờ.
Tóc xác định theo VỊ TRÍ: màu họ nâu trong vùng đầu, không phải viền tối sát da.

python design/forge/encode-sheet.py
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).parent
REPO = ROOT.parent.parent
BASE_V = 160
HEAD_ROWS, HEAD_HALF = 27, 15          # vùng đầu: hàng < 27, cột tâm ±15


def lum(c):
    return 0.299 * c[..., 0] + 0.587 * c[..., 1] + 0.114 * c[..., 2]


def brownish(c):
    r, g, b = (c[..., i].astype(int) for i in range(3))
    return (r > g) & (g >= b) & (r - b > 25)


def material_map(pal, f, mats, pose):
    """-1 trống · 0 cố định · 1 da · 2 tóc · 3 áo"""
    fh, fw = f.shape
    yy, xx = np.mgrid[0:fh, 0:fw]
    out = np.where(f >= 0, 0, -1)
    for code, name in ((1, "skin"), (3, "shirt")):
        out[np.isin(f, mats[name])] = code
    # bóng áo trùng màu quần sáng → chỉ tính là áo khi ở trên eo
    out[np.isin(f, mats.get("shirt_above_waist", [])) & (yy < mats.get("waist", 46))] = 3
    if pose == 6:                       # cốc cà phê trắng bên trái thân giữ màu thật
        out[(out == 3) & (xx <= 26) & (yy >= 30) & (yy <= 44)] = 0
    skin = out == 1
    col = np.zeros((fh, fw, 3), int)
    col[f >= 0] = pal[f[f >= 0]]
    L = lum(col)
    near_skin = np.zeros_like(skin)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            near_skin |= np.roll(np.roll(skin, dy, 0), dx, 1)
    head =(yy < HEAD_ROWS) & (np.abs(xx - fw // 2) <= HEAD_HALF)
    hair = head & (out == 0) & brownish(col) & ~((L < 60) & near_skin) & (L >= 35)
    out[hair] = 2
    return out, col


def main():
    mats = json.loads((ROOT / "materials.json").read_text(encoding="utf-8"))
    data = np.load(ROOT / "build" / "frames.npy", allow_pickle=True).item()
    rows = []
    for who in ("male", "female"):
        pal, frames = data[who]
        n, fh, fw = frames.shape
        row = np.zeros((fh, fw * n, 4), np.uint8)
        enc = []
        for pose, f in enumerate(frames):
            m, col = material_map(pal, f, mats[who], pose)
            enc.append((m, col))
        # độ sáng gốc của mỗi vật liệu = màu phổ biến nhất của vật liệu đó (cả 10 khung)
        base = {}
        for code in (1, 2, 3):
            cs = np.concatenate([col[m == code] for m, col in enc])
            u, cnt = np.unique(cs, axis=0, return_counts=True)
            base[code] = lum(u[cnt.argmax()].astype(float))
        for j, (m, col) in enumerate(enc):
            px = np.zeros((fh, fw, 4), np.uint8)
            fixed = m == 0
            c = np.clip(col, 1, 255)
            px[fixed, :3] = c[fixed]
            for code, pat in ((1, (1, 0, 1)), (2, (0, 1, 1)), (3, (0, 1, 0))):
                sel = m == code
                v = np.clip(np.round(BASE_V * lum(col[sel].astype(float)) / base[code]), 1, 255)
                for ch in range(3):
                    px[sel, ch] = v * pat[ch]
            px[m >= 0, 3] = 255
            row[:, j * fw:(j + 1) * fw] = px
        rows.append(row)
        print(who, {k: round(v, 1) for k, v in base.items()})
    sheet = np.concatenate(rows, 0)
    out = REPO / "src" / "art" / "assets" / "char-sheet.png"
    Image.fromarray(sheet, "RGBA").save(out)
    print(out, sheet.shape)


if __name__ == "__main__":
    main()
