"""Tủ đồ v9: ảnh Codex (poses/ + wardrobe/) → 2 sheet tách lớp + meta.

  src/art/assets/body-v9.png   (8 bộ đồ × 10 tư thế) × khung 64×72, 2 hàng giới (0 nam, 1 nữ)
  src/art/assets/head-v9.png   (10 kiểu tóc × [front, side]) × khung 64×72, 2 hàng giới
  src/art/assets/head-sleep-v9.png  10 kiểu tóc × đầu ÚP trên tay (tư thế 16 ngủ gục), cùng khung với thân
  design/forge/build/v9-meta.json   headDy theo tư thế (dán vào charsheet.js)

THÂN = khung đồ đã xoá vùng đầu (trên cằm, dải giữa) + tóc cũ thừa dưới cằm.
ĐẦU  = khung tóc (đứng / ngồi nghiêng) chỉ giữ đầu + tóc dài rủ dưới cằm.
Thiếu biến thể nào thì bỏ trống ô đó (runtime tự lùi về đồ 0 / tóc 0).
Mã cờ giống v8: da (v,0,v) · tóc (0,v,v) · áo (0,v,0), màu = tông × v/160.

python design/forge/build-wardrobe.py
"""
import colorsys
import sys
import json
from importlib.machinery import SourceFileLoader
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).parent
REPO = ROOT.parent.parent
bs = SourceFileLoader("bs", str(ROOT / "build-sheet.py")).load_module()
FW, FH = bs.FW, bs.FH
# 10 tư thế gốc (bắt buộc) + 2 dáng ĐI NGANG nhìn nghiêng phải (tuỳ chọn — thiếu thì runtime
# lùi về dáng đi thẳng 1/2). Tư thế ≥ 8 dùng đầu nghiêng.
POSES = bs.POSES + ["10-walks1", "11-walks2", "12-walkp"]   # 12 = nhịp chuyển chân (dùng cho cả 2 nửa chu kỳ)
# ĐỘNG TÁC THÊM (12/11/2026, tuỳ chọn — thiếu thì runtime lùi về dáng gần nhất): 13 vỗ tay · 14 vẫy tay (chính diện)
# · 15 vươn vai khi ngồi (nghiêng). Đầu nằm CỐ ĐỊNH như mọi tư thế: không đo đỉnh đầu (tay giơ cao làm đo sai).
POSES += ["13-clap", "14-wave", "15-stretch"]
# 16 NGỦ GỤC (12/11/2026): ảnh edit từ 08-sit1 (cùng canvas) → căn theo khung ngồi (REF_OF). Đầu KHÔNG ở chỗ cố định:
# thân xoá đầu theo SLEEP_MASK đo trên ảnh gốc, đầu úp lấy từ wardrobe/hair/<giới>-hNN-sleep → head-sleep-v9.png
POSES += ["16-sleep"]
SLEEP = 16
REF_OF = {16: 8}
CORE = len(bs.POSES)
STABLE = 13                                  # bảng màu / tông áo chỉ tính từ 13 khung cũ → thêm động tác không đổi màu cũ
SIDE = {8, 9, 10, 11, 12, 15}                # khung dùng đầu NGHIÊNG
RAISED = {7, 14}                             # tay giơ SANG HAI BÊN sát đầu (nhảy, vẫy) → chỉ xoá mặt + tóc + viền tối
# (vươn vai 15: tay giơ THẲNG trên đỉnh đầu → dải giữa sẽ xoá mất tay; dùng xoá theo hình đầu ngồi như thường)
FIXED_HEAD = {13, 14, 15, 16}                    # đỉnh đầu lấy theo dáng đứng / ngồi, không đo
N_OUTFIT, N_HAIR = 8, 10
GBASE = {"male": {1: 214.5, 2: 76.8, 3: 254.0}, "female": {1: 219.7, 2: 66.3, 3: 219.2}}
BASE_V = 160
CX = FW // 2
mats = json.loads((ROOT / "materials.json").read_text(encoding="utf-8"))


PAIR = {"01-walk1": "02-walk2", "02-walk2": "01-walk1", "03-type1": "04-type2", "04-type2": "03-type1",
        "08-sit1": "09-sit2", "09-sit2": "08-sit1", "10-walks1": "11-walks2", "11-walks2": "10-walks1"}
KIT = ROOT / "gemini-walkp"          # khung khép chân user tự tạo bằng app Gemini: <giới>-oNN/ket-qua.png


def gen(d):
    """ảnh nguồn của một thư mục biến thể; khung 12-walkp thiếu ảnh Codex → lấy ảnh Gemini trong KIT"""
    g = d / "takes" / "take-01" / "generated.png"
    if not g.exists() and d.name.endswith("-12-walkp"):
        k = KIT / d.name[:-len("-12-walkp")] / "ket-qua.png"
        if k.exists():
            return k
    return g


def _gen_old(d):
    return d / "takes" / "take-01" / "generated.png"


def lum(c):
    c = np.asarray(c, float)
    return 0.299 * c[..., 0] + 0.587 * c[..., 1] + 0.114 * c[..., 2]


def brownish(c):
    r, g, b = (c[..., i].astype(int) for i in range(3))
    return (r > g) & (g >= b) & (r - b > 25)


def hair_tone(c):
    """nâu tóc: nâu, không đỏ bão hoà (cà vạt), không be sáng (bóng áo)"""
    r, g = c[..., 0].astype(float), c[..., 1].astype(float)
    return brownish(c) & (g > 0.35 * r) & (lum(c) < 140)


def greenish(c):
    out = np.zeros(c.shape[:2], bool)
    for idx in np.ndindex(*c.shape[:2]):
        r, g, b = c[idx] / 255.0
        h, s, v = colorsys.rgb_to_hsv(r, g, b)
        out[idx] = 0.19 < h < 0.48 and s > 0.28 and v > 0.18
    return out


class Gender:
    def __init__(self, who):
        self.who = who
        base = [bs.load_fg(gen(ROOT / "poses" / f"{who}-{p}")) if gen(ROOT / "poses" / f"{who}-{p}").exists()
                else None for p in POSES]
        x0, y0, x1, y1 = bs.bbox(base[0][1])
        self.k = bs.BODY_H / (y1 - y0)
        self.band_center = int((y1 - y0) * 0.12)   # đỉnh đầu: tâm ngang không dính tay giơ
        self.base_src = base
        # palette gốc v8 để nhận màu da
        data = np.load(ROOT / "build" / "frames.npy", allow_pickle=True).item()
        pal = data[who][0]
        self.skin_rgb = pal[mats[who]["skin"]].astype(int)
        self.pal_v8 = pal

    def frame(self, src, pal, ref=None):
        """ref = ảnh tư thế gốc: biến thể (đồ/tóc) căn theo ĐÚNG phép đặt của gốc — Codex edit
        giữ nguyên khung, còn đo lại trên biến thể thì tóc búi/dựng làm lệch tâm đầu"""
        rgb, m = src
        rm = (ref or src)[1]
        bx0, by0, bx1, by1 = bs.bbox(rm)
        _, hcx = bs.head_width(rm, by0, self.band_center)
        cell = 1.0 / self.k
        return bs.downscale(rgb, m, pal, self.k, hcx - (FW / 2) * cell, by1 - FH * cell, FW, FH)

    def frame_own(self, src, pal, ref):
        """ảnh từ nguồn khác (Gemini): canvas và cỡ người khác hẳn ảnh gốc → co theo chiều cao người của
        chính nó cho bằng chiều cao tư thế gốc `ref`, chân chạm đáy, tâm đầu giữa khung"""
        rgb, m = src
        rb = bs.bbox(ref[1])
        bx0, by0, bx1, by1 = bs.bbox(m)
        k = self.k * (rb[3] - rb[1]) / (by1 - by0)
        _, hcx = bs.head_width(m, by0, int((by1 - by0) * 0.12))
        cell = 1.0 / k
        return bs.downscale(rgb, m, pal, k, hcx - (FW / 2) * cell, by1 - FH * cell, FW, FH)

    def palette(self, srcs, n=30):
        allpx = np.concatenate([rgb[m] for rgb, m in srcs])
        rng = np.random.default_rng(1)
        sample = allpx[rng.choice(len(allpx), min(150000, len(allpx)), replace=False)]
        q = Image.fromarray(sample.reshape(-1, 1, 3)).quantize(colors=n, method=Image.Quantize.MEDIANCUT)
        pal = np.array(q.getpalette()[:n * 3]).reshape(-1, 3)
        # ghim màu da gốc + trắng/xám: median-cut hay gộp giày/áo trắng với da sáng thành một màu
        extra = np.array([[250, 250, 248], [228, 228, 224], [196, 196, 192], [150, 150, 148]])
        return np.concatenate([pal, self.skin_rgb, extra])

    def is_skin(self, col):
        d = ((col[..., None, :].astype(int) - self.skin_rgb[None, None]) ** 2).sum(-1).min(-1)
        # da phải ấm (đỏ hơn lam rõ rệt) — giày trắng/kem, áo be không bị nhận nhầm là da
        warm = col[..., 0].astype(int) - col[..., 2].astype(int) > 40
        return (d < 28 ** 2) & warm


def to_rgb(pal, f):
    col = np.zeros(f.shape + (3,), int)
    col[f >= 0] = pal[f[f >= 0]]
    return col


# hàng cổ đầu tiên tính từ đỉnh đầu (đo tay trên khung đứng/ngồi gốc v8)
NECK = {"male": {"front": 28, "side": 27}, "female": {"front": 27, "side": 27}}


def head_top(f):
    """đỉnh đầu = hàng đầu tiên có pixel trong dải giữa (tay giơ nằm ngoài dải)"""
    return next(y for y in range(FH) if (f[y, CX - 12:CX + 13] >= 0).any())


def head_blob(f, col, G):
    """đầu úp của dáng ngủ gục: mảng màu tóc LỚN NHẤT (lấp lỗ) + da sát nó (tai, trán, gáy)"""
    lab, n = ndimage.label((f >= 0) & hair_tone(col))
    if not n:
        return np.zeros(f.shape, bool)
    big = ndimage.binary_fill_holes(lab == (np.bincount(lab.ravel())[1:].argmax() + 1))
    return big | (ndimage.binary_dilation(big, iterations=2) & G.is_skin(col))


def encode(col, alpha, code, base_l):
    out = np.zeros(col.shape[:2] + (4,), np.uint8)
    fixed = alpha & (code == 0)
    out[fixed, :3] = np.clip(col[fixed], 1, 255)
    for c, pat in ((1, (1, 0, 1)), (2, (0, 1, 1)), (3, (0, 1, 0))):
        sel = alpha & (code == c)
        if not sel.any():
            continue
        v = np.clip(np.round(BASE_V * lum(col[sel]) / base_l[c]), 1, 255)
        for ch in range(3):
            out[sel, ch] = v * pat[ch]
    out[alpha, 3] = 255
    return out


def main():
    body_rows, head_rows, sleep_rows, meta = [], [], [], {}
    # --only male-o07 female-o01 …: chỉ dựng lại các bộ đồ đó, giữ nguyên phần còn lại của sheet (nhanh)
    only = set(sys.argv[sys.argv.index("--only") + 1:]) if "--only" in sys.argv else None
    old_body = np.asarray(Image.open(REPO / "src/art/assets/body-v9.png").convert("RGBA")) if only else None
    old_head = np.asarray(Image.open(REPO / "src/art/assets/head-v9.png").convert("RGBA")) if only else None
    for who in ("male", "female"):
        G = Gender(who)
        # ---- hình học đầu từ bộ gốc ----
        pal0 = G.pal_v8                      # chỉ số materials.json neo theo palette v8
        base_frames = [(G.frame(s, pal0, G.base_src[REF_OF[i]]) if i in REF_OF else G.frame(s, pal0)) if s is not None else None
                       for i, s in enumerate(G.base_src)]
        # vùng ĐẦU ÚP của dáng ngủ gục = mảng tóc lớn nhất (mặt úp xuống, chỉ thấy tóc) + da sát tóc (tai, trán)
        sleep_mask = None
        if base_frames[SLEEP] is not None:
            c0 = to_rgb(pal0, base_frames[SLEEP])
            sleep_mask = ndimage.binary_dilation(head_blob(base_frames[SLEEP], c0, G), iterations=1) & (base_frames[SLEEP] >= 0)
        front_top, side_top = head_top(base_frames[0]), head_top(base_frames[8])
        tops = [head_top(f) if f is not None and i not in FIXED_HEAD else (side_top if i in SIDE else front_top)
                for i, f in enumerate(base_frames)]
        chin_off = NECK[who]
        yy0, xx0 = np.mgrid[0:FH, 0:FW]
        headmask = [ndimage.binary_dilation((base_frames[i] >= 0) & (yy0 < tops[i] + chin_off[v]) & (np.abs(xx0 - CX) <= 18))
                    for i, v in ((0, "front"), (8, "side"))]
        meta[who] = {"headDy": [t - (side_top if i in SIDE else front_top) for i, t in enumerate(tops)],
                     "neck": chin_off, "top": [front_top, side_top]}
        print(who, meta[who])
        # độ sáng gốc: da/tóc CỐ ĐỊNH theo giới (khớp v8 → đầu và thân cùng màu da);
        # áo tính riêng từng bộ đồ = màu áo phổ biến nhất của bộ đó
        base_l = dict(GBASE[who])

        # ---- THÂN: 8 bộ đồ × 10 tư thế ----
        gi = 0 if who == "male" else 1
        brow = np.zeros((FH, FW * N_OUTFIT * len(POSES), 4), np.uint8)
        if only:
            brow = old_body[gi * FH:(gi + 1) * FH].copy()
        for o in range(N_OUTFIT):
            if only and f"{who}-o{o:02d}" not in only:
                continue
            dirs = [ROOT / "poses" / f"{who}-{p}" if o == 0 else ROOT / "wardrobe/outfit" / f"{who}-o{o:02d}-{p}" for p in POSES]
            # thiếu MỘT khung trong cặp 2 nhịp (gõ 1/2, ngồi 1/2, đi 1/2…) → dùng khung còn lại của cặp
            # (khỏi phải vẽ thêm); căn theo tư thế gốc của khung thay thế
            refi = list(range(len(POSES)))
            if o > 0:
                for pi, d in enumerate(dirs):
                    q = PAIR.get(POSES[pi])
                    if not gen(d).exists() and q and gen(dirs[POSES.index(q)]).exists():
                        dirs[pi], refi[pi] = dirs[POSES.index(q)], POSES.index(q)
                        print(f"  {who}-o{o:02d}: {POSES[pi]} dùng tạm {q}")
            if not all(gen(d).exists() for d in dirs[:CORE]):
                print(f"  thiếu đồ {o}"); continue
            # ô đi ngang chỉ dựng khi có cả ảnh gốc (để căn) lẫn ảnh của bộ đồ
            ok = [gen(d).exists() and G.base_src[pi] is not None for pi, d in enumerate(dirs)]
            srcs = G.base_src if o == 0 else [bs.load_fg(gen(d)) if ok[pi] else None for pi, d in enumerate(dirs)]
            pal = pal0 if o == 0 else G.palette([s for s in srcs[:STABLE] if s is not None])
            items = []
            for pi, s in enumerate(srcs):
                if s is None:
                    items.append(None); continue
                if o > 0 and gen(dirs[pi]).parent.parent == KIT:
                    f = G.frame_own(s, pal, G.base_src[pi])        # ảnh Gemini: khung/cỡ khác → tự căn
                else:
                    f = base_frames[pi] if o == 0 else G.frame(s, pal, G.base_src[REF_OF.get(refi[pi], refi[pi])])
                col = to_rgb(pal, f)
                alpha = f >= 0
                top = tops[pi]
                chin = top + chin_off["side" if pi in SIDE else "front"]
                yy, xx = np.mgrid[0:FH, 0:FW]
                # xoá đầu cũ theo ĐÚNG hình đầu gốc (khung đứng/ngồi không có tay trên cằm,
                # đầu cùng chỗ ở mọi tư thế) + pixel màu tóc còn sót; tay giơ sát cổ khi nhảy được giữ
                adx = np.abs(xx - CX)
                hm = headmask[1 if pi in SIDE else 0]
                if who == "female":
                    # NỮ: headmask nới 1px lấn xuống hàng CỔ ngay dưới cằm, mà lớp đầu chỉ giữ tới cằm (HEAD_SPLIT 29) → hàng
                    # 29 trống, cổ "thủng" thấy nền (người dùng báo 12/11/2026). Chỉ xoá trên cằm, thân giữ lại cổ.
                    # (Nam đầu phủ tới hàng 30 nên không bị — giữ nguyên để ô cũ không đổi.)
                    hm = hm & (yy < chin)
                headzone = hm | ((yy < chin) & (adx <= 17) & hair_tone(col))
                if pi == SLEEP:    # ngủ gục: đầu nằm trên tay — xoá theo hình đầu úp đo trên ảnh gốc
                    headzone = sleep_mask | (ndimage.binary_dilation(sleep_mask, iterations=3) & hair_tone(col))
                elif pi in RAISED:   # nhảy / vẫy / vươn vai: tay giơ xuyên qua vùng tóc → chỉ xoá mặt + tóc + viền tối
                    headzone = (yy < chin) & ((adx <= 10) | ((adx <= 18) & hair_tone(col))
                                              | (hm & (lum(col) < 45)))
                # tóc cũ thừa dưới cằm = mảng màu tóc NỐI LIỀN vùng đầu (không ăn cà vạt / viền tay)
                cand = (f >= 0) & hair_tone(col) & (np.abs(xx - CX) <= 24) & (yy < chin + 16)
                lab, _ = ndimage.label(cand)
                ids = np.unique(lab[(yy < chin) & (lab > 0)])
                oldhair = np.isin(lab, ids) & (yy >= chin) & (pi != SLEEP)
                alpha &= ~(headzone | oldhair)
                code = np.zeros((FH, FW), int)
                code[G.is_skin(col)] = 1
                if o == 0:
                    code[np.isin(f, mats[who]["shirt"])] = 3
                    for i in mats[who].get("shirt_above_waist", []):
                        code[(f == i) & (yy < mats[who].get("waist", 46))] = 3
                    if pi == 6:
                        code[(code == 3) & (xx <= 26) & (yy >= 30) & (yy <= 44)] = 0
                else:
                    code[greenish(col) & (code == 0)] = 3
                items.append((col, alpha, code))
            if o > 0:
                # tông giữa = trung vị độ sáng áo (màu phổ biến nhất có thể là sợi len/bóng tối
                # → mọi tông sáng hơn bị đẩy gần trắng, áo bạc màu)
                cs = np.concatenate([it[0][it[1] & (it[2] == 3)] for it in items[:STABLE] if it])
                base_l[3] = float(np.median(lum(cs)))
            for pi, it in enumerate(items):
                if it is None:
                    continue
                col, alpha, code = it
                x = (o * len(POSES) + pi) * FW
                brow[:, x:x + FW] = encode(col, alpha, code, base_l)
            base_l[3] = GBASE[who][3]
        body_rows.append(brow)

        # ---- ĐẦU: 10 kiểu tóc × front/side ----
        hrow = np.zeros((FH, FW * N_HAIR * 2, 4), np.uint8)
        if only:
            head_rows.append(old_head[gi * FH:(gi + 1) * FH].copy())
            sleep_rows.append(np.zeros((FH, FW * N_HAIR, 4), np.uint8))
            continue
        for h in range(N_HAIR):
            for vi, view in enumerate(("front", "side")):
                d = (ROOT / "poses" / f"{who}-{'00-stand' if view == 'front' else '08-sit1'}") if h == 0 \
                    else ROOT / "wardrobe/hair" / f"{who}-h{h:02d}-{view}"
                if not gen(d).exists():
                    print(f"  thiếu tóc {h} {view}"); continue
                src = bs.load_fg(gen(d))
                pal = pal0 if h == 0 else G.palette([src])
                f = G.frame(src, pal, G.base_src[0 if view == "front" else 8])
                col = to_rgb(pal, f)
                top = front_top if view == "front" else side_top    # cùng phép đặt với gốc
                chin = top + chin_off[view]
                yy, xx = np.mgrid[0:FH, 0:FW]
                alpha = f >= 0
                band = 16 if view == "side" else 24
                # dưới cằm chỉ giữ TÓC nối liền mái tóc trên đầu (+ viền tối sát tóc đó)
                cand = alpha & hair_tone(col) & (np.abs(xx - CX) <= band) & (yy < chin + 22)
                lab, _ = ndimage.label(cand)
                ids = np.unique(lab[(yy < chin) & (lab > 0)])
                long_hair = np.isin(lab, ids) & (yy >= chin)
                ring = ndimage.binary_dilation(long_hair) & alpha & (lum(col) < 60) & (yy >= chin)
                alpha &= ((yy < chin) & (np.abs(xx - CX) <= 24)) | long_hair | ring
                yy2 = yy
                code = np.zeros((FH, FW), int)
                skin = G.is_skin(col) & alpha
                code[skin] = 1
                near_skin = np.zeros_like(skin)
                for a in (-1, 0, 1):
                    for b in (-1, 0, 1):
                        near_skin |= np.roll(np.roll(skin, a, 0), b, 1)
                L = lum(col)
                skin_n = sum(np.roll(np.roll(skin, a, 0), b, 1).astype(int)
                             for a in (-1, 0, 1) for b in (-1, 0, 1))
                # viền mặt/cằm kẹp giữa da (≥3 láng giềng da) giữ màu thật, không nhuộm như tóc
                hair = alpha & ~skin & hair_tone(col) & (skin_n <= 2) & (L >= 22)
                code[hair] = 2
                x = (h * 2 + vi) * FW
                hrow[:, x:x + FW] = encode(col, alpha, code, base_l)
        head_rows.append(hrow)

        # ---- ĐẦU ÚP (ngủ gục): 10 kiểu tóc, cùng khung với thân tư thế 16 ----
        srow = np.zeros((FH, FW * N_HAIR, 4), np.uint8)
        for h in range(N_HAIR if sleep_mask is not None else 0):
            d = ROOT / "poses" / f"{who}-16-sleep" if h == 0 else ROOT / "wardrobe/hair" / f"{who}-h{h:02d}-sleep"
            if not gen(d).exists():
                print(f"  thiếu tóc ngủ {h}"); continue
            src = bs.load_fg(gen(d))
            pal = pal0 if h == 0 else G.palette([src])
            f = G.frame(src, pal, G.base_src[REF_OF[SLEEP]])
            col = to_rgb(pal, f)
            alpha = f >= 0
            L = lum(col)
            region = ndimage.binary_dilation(head_blob(f, col, G), iterations=1) | sleep_mask
            alpha &= region & (hair_tone(col) | G.is_skin(col) | (L < 60))
            code = np.zeros((FH, FW), int)
            skin = G.is_skin(col) & alpha
            code[skin] = 1
            code[alpha & ~skin & hair_tone(col) & (L >= 22)] = 2
            srow[:, h * FW:(h + 1) * FW] = encode(col, alpha, code, base_l)
        sleep_rows.append(srow)

    assets = REPO / "src/art/assets"
    Image.fromarray(np.concatenate(body_rows, 0), "RGBA").save(assets / "body-v9.png")
    Image.fromarray(np.concatenate(head_rows, 0), "RGBA").save(assets / "head-v9.png")
    if not only:
        Image.fromarray(np.concatenate(sleep_rows, 0), "RGBA").save(assets / "head-sleep-v9.png")
    (ROOT / "build" / "v9-meta.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
    print("ok")


if __name__ == "__main__":
    main()
