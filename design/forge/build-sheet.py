"""Ảnh Codex (design/forge/poses/<giới>-NN-*) → khung pixel 48×72 + bảng màu.

Bước 1 (mặc định): tách nền magenta, đo, thu nhỏ majority-vote, xuất preview
  + palette.json (mỗi màu: rgb, số pixel, hàng trung bình) để gán vật liệu.
Bước 2 (--materials materials.json): mã hoá vật liệu da/tóc/áo thành màu cờ
  có độ sáng, ghép src/art/assets/char-sheet.png.

python design/forge/build-sheet.py [--materials design/forge/materials.json]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).parent
POSES = ["00-stand", "01-walk1", "02-walk2", "03-type1", "04-type2",
         "05-phone", "06-coffee", "07-dance", "08-sit1", "09-sit2"]
GENDERS = ["male", "female"]
FW, FH = 64, 72          # khung sheet (thân danh nghĩa 48 rộng, dư 8 mỗi bên cho tay dang)
BODY_H = 70              # chiều cao người đứng (px game)
NCOL = 30                # số màu mỗi giới


def load_fg(path):
    a = np.asarray(Image.open(path).convert("RGB")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (r > 140) & (b > 140) & (g < 120) & (np.abs(r - b) < 80)
    fg = ~bg
    lab, n = ndimage.label(fg)
    sizes = ndimage.sum(fg, lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= 400])
    return a.astype(np.uint8), keep


def bbox(mask):
    ys, xs = np.nonzero(mask)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def head_width(mask, top, band):
    ys, xs = np.nonzero(mask[top:top + band])
    return xs.max() - xs.min() + 1, (xs.max() + xs.min()) / 2


def downscale(rgb, mask, pal, k, ox, oy, w, h, dark_sum=200):
    """Majority vote: mỗi pixel đích = màu palette phủ nhiều nhất trong ô nguồn."""
    flat = rgb.reshape(-1, 3).astype(np.int32)
    d = ((flat[:, None, :] - pal[None, :, :]) ** 2).sum(-1)
    idx = d.argmin(1).reshape(mask.shape)
    idx[~mask] = -1
    out = np.full((h, w), -1, np.int16)
    cell = 1.0 / k
    # màu viền: nét mảnh thì vẫn giữ. dark_sum hạ xuống cho nhân vật mặc đồ tối (vest navy của sếp
    # cũng < 200 → nét viền giữa hai chân bị chính màu quần nuốt mất)
    dark = set(np.nonzero(pal.sum(1) < dark_sum)[0].tolist())
    for ty in range(h):
        for tx in range(w):
            x0, y0 = ox + tx * cell, oy + ty * cell
            xs = slice(max(0, int(round(x0))), max(0, int(round(x0 + cell))))
            ys = slice(max(0, int(round(y0))), max(0, int(round(y0 + cell))))
            blk = idx[ys, xs].ravel()
            if blk.size == 0:
                continue
            vals, cnt = np.unique(blk, return_counts=True)
            if cnt[vals == -1].sum() * 2 > blk.size:
                continue
            m = vals != -1
            dk = np.array([v in dark for v in vals])
            if cnt[dk].sum() * 4 >= cnt[m].sum():
                out[ty, tx] = vals[dk][cnt[dk].argmax()]
            else:
                out[ty, tx] = vals[m][cnt[m].argmax()]
    return out


def process_gender(who):
    srcs = [ROOT / "poses" / f"{who}-{p}" / "takes" / "take-01" / "generated.png" for p in POSES]
    data = [load_fg(s) for s in srcs]
    # palette chung cho cả 10 tư thế
    allpx = np.concatenate([rgb[m] for rgb, m in data])
    sample = allpx[np.random.default_rng(1).choice(len(allpx), min(200000, len(allpx)), replace=False)]
    q = Image.fromarray(sample.reshape(-1, 1, 3)).quantize(colors=NCOL, method=Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[:NCOL * 3]).reshape(-1, 3)
    # thước đo: chiều cao đứng → hệ số; đầu đo bằng chiều rộng dải đầu để soát đồng đều
    x0, y0, x1, y1 = bbox(data[0][1])
    standH = y1 - y0
    k = BODY_H / standH
    band = int(standH * 0.25)
    hw0, _ = head_width(data[0][1], y0, band)
    frames, info = [], []
    for p, (rgb, m) in zip(POSES, data):
        bx0, by0, bx1, by1 = bbox(m)
        hw, hcx = head_width(m, by0, band)
        info.append(f"{p}: bbox h={by1 - by0} w={bx1 - bx0} headW={hw} ({hw / hw0:.2f})")
        # đặt chân chạm hàng cuối, tâm đầu ở giữa khung
        cell = 1.0 / k
        oy = by1 - FH * cell
        ox = hcx - (FW / 2) * cell
        frames.append(downscale(rgb, m, pal, k, ox, oy, FW, FH))
    return pal, frames, info


def main():
    np.random.seed(0)
    out = ROOT / "build"
    out.mkdir(exist_ok=True)
    report = {}
    allframes = {}
    for who in GENDERS:
        pal, frames, info = process_gender(who)
        allframes[who] = (pal, frames)
        print(who, *info, sep="\n  ")
        stats = []
        for i, c in enumerate(pal):
            ys = np.concatenate([np.nonzero(f == i)[0] for f in frames])
            stats.append({"i": i, "rgb": "#%02X%02X%02X" % tuple(c), "n": int(ys.size),
                          "meanY": round(float(ys.mean()), 1) if ys.size else None})
        report[who] = stats
        # preview 6x
        prev = Image.new("RGBA", (FW * len(frames), FH), (200, 190, 220, 255))
        for j, f in enumerate(frames):
            im = np.zeros((FH, FW, 4), np.uint8)
            im[f >= 0, :3] = pal[f[f >= 0]]
            im[f >= 0, 3] = 255
            prev.alpha_composite(Image.fromarray(im), (j * FW, 0))
        prev.resize((prev.width * 4, prev.height * 4), Image.NEAREST).save(out / f"{who}-preview.png")
        # swatch có số thứ tự
        sw = Image.new("RGB", (NCOL * 40, 40))
        for i, c in enumerate(pal):
            sw.paste(tuple(int(v) for v in c), (i * 40, 0, i * 40 + 40, 40))
        sw.save(out / f"{who}-swatch.png")
    (out / "palette.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
    np.save(out / "frames.npy", {w: (p, np.stack(f)) for w, (p, f) in allframes.items()}, allow_pickle=True)
    print(out)


if __name__ == "__main__":
    main()
