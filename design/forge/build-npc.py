"""Model NPC RIÊNG (sếp, cô lao công…) → src/art/assets/<model>-v9.png — màu cố định, không nhuộm.

Sheet CỐ ĐỊNH 7 cột × khung 64×72 (khớp charsheet.js):
  đứng (chính diện) · sải A · chuyển chân · sải B · chuyển chân · hành động 1 · hành động 2
Các cột đi/hành động nhìn sang PHẢI (runtime lật gương khi cần). Ảnh tuỳ chọn thiếu → chép ô thay thế.
Nguồn: ảnh tạo bằng app Gemini trong design/forge/<dir>/ (xem HUONG-DAN.txt ở đó). Ảnh mỗi lần tải
một cỡ nên co theo TỪNG ảnh; dáng hành động co theo cỡ mặt.

python design/forge/build-npc.py boss|cleaner
"""
import sys
from importlib.machinery import SourceFileLoader
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).parent
REPO = ROOT.parent.parent
bs = SourceFileLoader("bs", str(ROOT / "build-sheet.py")).load_module()

# stand/A/B bắt buộc · p1/p2 = chuyển chân · act = 2 dáng hành động (sếp: la mắng; lao công: lau nhà)
# dark_sum: ngưỡng nét viền (hạ xuống khi đồ tối) · far_leg: làm tối chân phía xa (quần tối màu navy)
MODELS = {
    "boss": dict(dir="gemini-boss", stand="sep-dung-1.png", A="sep-di-1.png", B="sep-di-2.png",
                 p1="sep-di-1b.png", p2="sep-di-2b.png", act=["sep-la-1.png", "sep-la-2.png"],
                 acts=dict(bow=["sep-vai-1.png", "sep-vai-2.png"], give=["sep-trao-1.png", "sep-trao-2.png"],
                           clap=["sep-vo-tay-1.png", "sep-vo-tay-2.png"], mic=["sep-mic-1.png", "sep-mic-2.png"]),
                 dark_sum=70, far_leg=True),
    "cleaner": dict(dir="gemini-lao-cong", stand="lc-dung.png", A="lc-di-1.png", B="lc-di-2.png",
                    p1="lc-di-1b.png", p2="lc-di-2b.png", act=["lc-lau-1.png", "lc-lau-2.png"],
                    dark_sum=200, far_leg=False),
    "shipper": dict(dir="gemini-shipper", stand="ship-dung.png", A="ship-di-1.png", B="ship-di-2.png",
                    p1="ship-di-1b.png", p2="ship-di-2b.png", act=[],
                    acts=dict(give=["ship-trao-1.png", "ship-trao-2.png"], carry=["ship-om-1.png", "ship-om-2.png"]),
                    dark_sum=200, far_leg=False),
    "courier": dict(dir="gemini-van-thu", stand="vt-dung.png", A="vt-di-1.png", B="vt-di-2.png",
                    p1="vt-di-1b.png", p2="vt-di-2b.png", act=[],
                    acts=dict(give=["vt-trao-1.png", "vt-trao-2.png"], carry=["vt-om-1.png", "vt-om-2.png"]),
                    dark_sum=200, far_leg=False),
    "it": dict(dir="gemini-it", stand="it-dung.png", A="it-di-1.png", B="it-di-2.png",
               p1="it-di-1b.png", p2="it-di-2b.png", act=[],
               acts=dict(carry=["it-om-1.png", "it-om-2.png"], fix=["it-sua-1.png", "it-sua-2.png"]),
               dark_sum=200, far_leg=False),
}
# ĐỘNG TÁC có tên — mỗi động tác 2 cột nối sau 7 cột cố định, THỨ TỰ PHẢI KHỚP NPC_ACTS (charsheet.js)
# và khung BODY_<ACT>1/2 = 16 + 2·i (sprites.js). Ảnh thiếu → ô trống, runtime đứng yên thay.
ACTS = ["bow", "give", "clap", "mic", "carry", "fix"]

# chân phía xa trong 2 khung sải (nhìn nghiêng phải): khung A chân gần bước trước → chân xa ở SAU (trái);
# khung B ngược lại. Vùng chân tính từ hàng LEG_TOP (dưới gấu áo vest).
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
    name = sys.argv[1] if len(sys.argv) > 1 else "boss"
    cfg = MODELS[name]
    GB = ROOT / cfg["dir"]
    SRC = [GB / cfg["stand"], GB / cfg["A"], GB / cfg["B"]]
    PASS = [GB / cfg["p1"], GB / cfg["p2"]]
    SCOLD = [GB / f for f in cfg["act"]] or [GB / "_khong-co_.png"] * 2
    if not all(p.exists() for p in SRC):
        raise SystemExit(f"thiếu ảnh bắt buộc: {[p.name for p in SRC if not p.exists()]} trong {GB}")
    # nhìn nghiêng 2 nhịp chuyển chân gần như y hệt → thiếu sep-di-2b thì dùng lại sep-di-1b
    pick = lambda *c: next(p for p in c if p.exists())
    # sheet CỐ ĐỊNH 7 cột (khớp charsheet.js): đứng · sải A · chuyển · sải B · chuyển · la 1 · la 2
    order = [(SRC[0], "stand"), (SRC[1], "A"), (pick(PASS[0], SRC[1]), "pass"), (SRC[2], "B"),
             (pick(PASS[1], PASS[0], SRC[2]), "pass"), (pick(SCOLD[0], SRC[0]), "scold"),
             (pick(SCOLD[1], SCOLD[0], SRC[0]), "scold")]
    # động tác có tên: cặp cột cho từng mục ACTS; thiếu ảnh → None (ô trống)
    acts = cfg.get("acts", {})
    for a in ACTS:
        files = [GB / f for f in acts.get(a, [])]
        for j in range(2):
            p = next((q for q in files[j:] + files[:j] if q.exists()), None) if files else None
            order.append((p, "scold"))
    five = PASS[0].exists()
    have = [p for p, _ in order if p is not None]
    loaded = {p: bs.load_fg(p) for p in dict.fromkeys(have)}
    data = [loaded[p] if p is not None else None for p, _ in order]
    # bảng màu CHỈ từ 7 khung gốc (giữ nguyên màu sheet cũ khi thêm động tác); động tác ánh xạ vào bảng này
    allpx = np.concatenate([rgb[m] for rgb, m in data[:7]])
    rng = np.random.default_rng(1)
    sample = allpx[rng.choice(len(allpx), min(150000, len(allpx)), replace=False)]
    q = Image.fromarray(sample.reshape(-1, 1, 3)).quantize(colors=32, method=Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[:96]).reshape(-1, 3)
    pal = np.concatenate([pal, [[8, 10, 18]]])      # ghim màu nét viền đen (median-cut hay gộp với navy)
    sheet = np.zeros((bs.FH, bs.FW * len(order), 4), np.uint8)
    for i, d in enumerate(data):
        if d is None:
            continue                                   # động tác chưa có ảnh → ô trống
        rgb, m = d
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
        ox = hcx - (bs.FW / 2) * cell
        # dáng hành động cầm đồ vươn xa (cây lau nhà) → dịch khung cho vừa, khỏi bị cắt mép
        if order[i][1] == "scold":
            if bx1 > ox + bs.FW * cell: ox = bx1 - (bs.FW - 1) * cell
            if bx0 < ox: ox = min(ox, bx0 - cell)
        f = bs.downscale(rgb, m, pal, k, ox, by1 - bs.FH * cell, bs.FW, bs.FH, dark_sum=cfg["dark_sum"])
        a = f >= 0
        px = np.zeros((bs.FH, bs.FW, 4), np.uint8)
        px[a, :3] = np.clip(pal[f[a]], 1, 255)     # kênh 0 → 1: không trùng mã cờ nhuộm
        px[a, 3] = 255
        role = order[i][1]
        if cfg["far_leg"] and role in FAR_LEG:                     # khung đi: chân phía XA tối hơn một tông → thấy rõ 2 chân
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
    out = REPO / f"src/art/assets/{name}-v9.png"
    Image.fromarray(sheet, "RGBA").save(out)
    Image.fromarray(sheet, "RGBA").resize((bs.FW * len(order) * 4, bs.FH * 4), Image.NEAREST).save(ROOT / f"build/{name}-preview.png")
    got = [a for k, a in enumerate(ACTS) if order[7 + 2 * k][0] is not None]
    print(out, f"{len(order)} cột ·", "đi 4 khung" if five else "đi 2 khung (thiếu ảnh chuyển chân)", "·",
          f"hành động {sum(p.exists() for p in SCOLD)}/2 ảnh · động tác: {', '.join(got) or 'chưa có'}")


if __name__ == "__main__":
    main()
