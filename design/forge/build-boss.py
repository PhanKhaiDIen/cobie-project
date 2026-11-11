"""Model SẾP riêng → src/art/assets/boss-v9.png (3 cột × khung 64×72, màu cố định, không nhuộm).

7 cột: đứng (chính diện) · sải A · chuyển chân · sải B · chuyển chân · la mắng 1 · la mắng 2
(các cột đi/la nhìn sang PHẢI, runtime lật gương khi cần). Ảnh tuỳ chọn thiếu → chép ô thay thế.
Nguồn: design/forge/gemini-boss/ (app Gemini, xem HUONG-DAN.txt):
  danh sách SRC bên dưới (đứng, đi 1, đi 2) — ảnh mỗi lần tải khác cỡ nên co theo TỪNG ảnh
python design/forge/build-boss.py
"""
from importlib.machinery import SourceFileLoader
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).parent
REPO = ROOT.parent.parent
bs = SourceFileLoader("bs", str(ROOT / "build-sheet.py")).load_module()
GB = ROOT / "gemini-boss"
# đứng · đi ngang 1 · đi ngang 2 (bản user chọn; ảnh Gemini có ✦ watermark góc — load_fg bỏ đốm nhỏ)
SRC = [GB / "sep-dung-1.png", GB / "sep-di-1.png", GB / "sep-di-2.png"]
# 2 ảnh CHUYỂN CHÂN (tuỳ chọn) → chu kỳ đi 4 khung: sải A · chuyển A→B · sải B · chuyển B→A
PASS = [GB / "sep-di-1b.png", GB / "sep-di-2b.png"]
# 2 ảnh LA MẮNG nhìn nghiêng phải (tuỳ chọn; thiếu thì dùng dáng đứng): chỉ tay quát · giơ 2 nắm đấm
SCOLD = [GB / "sep-la-1.png", GB / "sep-la-2.png"]


# chân phía xa trong 2 khung đi (nhìn nghiêng phải): khung 1 chân gần bước trước → chân xa ở SAU (trái);
# khung 2 ngược lại. Vùng chân tính từ hàng LEG_TOP (dưới gấu áo vest).
FAR_LEG = {"A": "left", "B": "right"}
LEG_TOP = 52


def face_size(rgb, m):
    """cỡ đầu = căn diện tích mảng DA MẶT lớn nhất ở nửa trên người (ổn định hơn tóc: tóc bị
    kính/thái dương bạc cắt thành nhiều mảng)"""
    c = rgb.astype(int)
    x0, y0, x1, y1 = bs.bbox(m)
    skin = m & (c[..., 0] > 200) & (c[..., 1] > 150) & (c[..., 2] > 100) & (c[..., 0] - c[..., 2] > 50)
    skin[int(y0 + (y1 - y0) * 0.45):] = False
    lab, n = ndimage.label(skin)
    return float(np.sqrt(max((lab == j).sum() for j in range(1, n + 1))))


def main():
    if not all(p.exists() for p in SRC):
        raise SystemExit("thiếu ảnh sếp đứng / sải bước — xem hướng dẫn đầu file")
    # nhìn nghiêng 2 nhịp chuyển chân gần như y hệt → thiếu sep-di-2b thì dùng lại sep-di-1b
    pick = lambda *c: next(p for p in c if p.exists())
    # sheet CỐ ĐỊNH 7 cột (khớp charsheet.js): đứng · sải A · chuyển · sải B · chuyển · la 1 · la 2
    order = [(SRC[0], "stand"), (SRC[1], "A"), (pick(PASS[0], SRC[1]), "pass"), (SRC[2], "B"),
             (pick(PASS[1], PASS[0], SRC[2]), "pass"), (pick(SCOLD[0], SRC[0]), "scold"),
             (pick(SCOLD[1], SCOLD[0], SRC[0]), "scold")]
    five = PASS[0].exists()
    have = [p for p, _ in order]
    data = [bs.load_fg(p) for p in have]
    allpx = np.concatenate([rgb[m] for rgb, m in data])
    rng = np.random.default_rng(1)
    sample = allpx[rng.choice(len(allpx), min(150000, len(allpx)), replace=False)]
    q = Image.fromarray(sample.reshape(-1, 1, 3)).quantize(colors=32, method=Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[:96]).reshape(-1, 3)
    pal = np.concatenate([pal, [[8, 10, 18]]])      # ghim màu nét viền đen (median-cut hay gộp với navy)
    sheet = np.zeros((bs.FH, bs.FW * len(order), 4), np.uint8)
    for i, (rgb, m) in enumerate(data):
        bx0, by0, bx1, by1 = bs.bbox(m)
        # mỗi ảnh Gemini một cỡ canvas/người → co theo chiều cao người của CHÍNH ảnh đó
        k = bs.BODY_H / (by1 - by0)          # sếp cao bằng nhân viên (70px), chỉ to ngang hơn
        if order[i][1] == "scold":
            # dáng la: giơ tay/chồm người làm đổi chiều cao khung → co theo CỠ ĐẦU so với khung chuyển chân
            ref_rgb, ref_m = data[2]
            rb = bs.bbox(ref_m)
            k = bs.BODY_H / (rb[3] - rb[1]) * face_size(ref_rgb, ref_m) / face_size(rgb, m)
        band = int((by1 - by0) * 0.12)
        _, hcx = bs.head_width(m, by0, band)
        cell = 1.0 / k
        f = bs.downscale(rgb, m, pal, k, hcx - (bs.FW / 2) * cell, by1 - bs.FH * cell, bs.FW, bs.FH, dark_sum=70)
        a = f >= 0
        px = np.zeros((bs.FH, bs.FW, 4), np.uint8)
        px[a, :3] = np.clip(pal[f[a]], 1, 255)     # kênh 0 → 1: không trùng mã cờ nhuộm
        px[a, 3] = 255
        role = order[i][1]
        if role in FAR_LEG:                     # khung đi: chân phía XA tối hơn một tông → thấy rõ 2 chân
            c = px[..., :3].astype(int)
            navy = a & (c.sum(-1) >= 70) & (c[..., 2] > c[..., 0] + 8)
            navy[:LEG_TOP] = False
            lab, n = ndimage.label(navy)
            big = sorted(range(1, n + 1), key=lambda j: -(lab == j).sum())[:2]
            if len(big) == 2:
                big.sort(key=lambda j: np.nonzero(lab == j)[1].mean())      # trái → phải
                far = lab == big[0 if FAR_LEG[role] == "left" else 1]
                px[far, :3] = np.clip(c[far] * 0.7, 1, 255)
        sheet[:, i * bs.FW:(i + 1) * bs.FW] = px
    out = REPO / "src/art/assets/boss-v9.png"
    Image.fromarray(sheet, "RGBA").save(out)
    Image.fromarray(sheet, "RGBA").resize((bs.FW * len(order) * 4, bs.FH * 4), Image.NEAREST).save(ROOT / "build/boss-preview.png")
    print(out, "7 cột ·", "đi 4 khung" if five else "đi 2 khung (thiếu sep-di-1b)", "·",
          f"la mắng {sum(p.exists() for p in SCOLD)}/2 ảnh")


if __name__ == "__main__":
    main()
