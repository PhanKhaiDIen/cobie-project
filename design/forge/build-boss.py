"""Model SẾP riêng → src/art/assets/boss-v9.png (3 cột × khung 64×72, màu cố định, không nhuộm).

Cột: 0 đứng (chính diện) · 1-2 ĐI NGANG nhìn sang phải (runtime lật gương khi đi sang trái).
Nguồn: design/forge/gemini-boss/ (app Gemini, xem HUONG-DAN.txt):
  danh sách SRC bên dưới (đứng, đi 1, đi 2) — ảnh mỗi lần tải khác cỡ nên co theo TỪNG ảnh
python design/forge/build-boss.py
"""
from importlib.machinery import SourceFileLoader
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).parent
REPO = ROOT.parent.parent
bs = SourceFileLoader("bs", str(ROOT / "build-sheet.py")).load_module()
GB = ROOT / "gemini-boss"
# đứng · đi ngang 1 · đi ngang 2 (bản user chọn; ảnh Gemini có ✦ watermark góc — load_fg bỏ đốm nhỏ)
SRC = [GB / "sep-dung-1.png", GB / "sep-di-1.png", GB / "sep-di-2.png"]


def main():
    have = [p for p in SRC if p.exists()]
    if not have:
        raise SystemExit("chưa có ảnh sếp — xem hướng dẫn đầu file")
    data = [bs.load_fg(p) for p in have]
    allpx = np.concatenate([rgb[m] for rgb, m in data])
    rng = np.random.default_rng(1)
    sample = allpx[rng.choice(len(allpx), min(150000, len(allpx)), replace=False)]
    q = Image.fromarray(sample.reshape(-1, 1, 3)).quantize(colors=32, method=Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[:96]).reshape(-1, 3)
    sheet = np.zeros((bs.FH, bs.FW * 3, 4), np.uint8)
    for i, (rgb, m) in enumerate(data):
        bx0, by0, bx1, by1 = bs.bbox(m)
        # mỗi ảnh Gemini một cỡ canvas/người → co theo chiều cao người của CHÍNH ảnh đó
        k = bs.BODY_H / (by1 - by0)          # sếp cao bằng nhân viên (70px), chỉ to ngang hơn
        band = int((by1 - by0) * 0.12)
        _, hcx = bs.head_width(m, by0, band)
        cell = 1.0 / k
        f = bs.downscale(rgb, m, pal, k, hcx - (bs.FW / 2) * cell, by1 - bs.FH * cell, bs.FW, bs.FH)
        a = f >= 0
        px = np.zeros((bs.FH, bs.FW, 4), np.uint8)
        px[a, :3] = np.clip(pal[f[a]], 1, 255)     # kênh 0 → 1: không trùng mã cờ nhuộm
        px[a, 3] = 255
        sheet[:, i * bs.FW:(i + 1) * bs.FW] = px
    out = REPO / "src/art/assets/boss-v9.png"
    Image.fromarray(sheet, "RGBA").save(out)
    Image.fromarray(sheet, "RGBA").resize((bs.FW * 3 * 4, bs.FH * 4), Image.NEAREST).save(ROOT / "build/boss-preview.png")
    print(out, f"{len(have)}/3 tư thế")


if __name__ == "__main__":
    main()
