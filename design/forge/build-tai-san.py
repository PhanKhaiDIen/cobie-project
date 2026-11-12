"""Tài sản vẽ bằng app (gemini-tai-san/<món>/ket-qua.png + dem.png) → sheet cho runtime.

  src/art/assets/taisan-v1.png   mọi món xếp thành hàng, nền trong suốt, đúng cỡ PIXEL THẬT trong game
  src/art/taisan-meta.js         TAISAN_META = { id: { x, y, w, h, nx, ny (bản đêm) }, … } — scenes-home.js đọc

Cỡ đích theo LOGIC của cảnh (×1.5 = pixel thật, nhân vật đứng cao 48 logic = 72 thật):
  nhà theo CHIỀU CAO, xe theo CHIỀU DÀI (xe to hơn bản vẽ code ~1.3 lần cho nhân vật chibi ngồi vừa yên / vừa kính).
Tách nền: điểm gần hồng tím #FF00FF (kể cả viền pha hồng) → trong suốt. Thu nhỏ BOX rồi lượng tử hoá bảng màu
để mép không bị nhoè. Món nào chưa có ảnh thì bỏ qua — runtime vẽ bằng code như cũ.

python design/forge/build-tai-san.py
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).parent
REPO = ROOT.parent.parent
SRC = ROOT / "gemini-tai-san"
S = 1.5                                                    # SCENE_SCALE
# id runtime: (thư mục, "h" | "w", cỡ logic)
ITEMS = {
    "tro":     ("nha-1-tro", "h", 52),
    "trogac":  ("nha-2-tro-gac", "h", 70),
    "ccmini":  ("nha-3-chung-cu-mini", "h", 74),
    "canho":   ("nha-4-can-ho", "h", 75),
    "nhapho":  ("nha-5-nha-pho", "h", 74),
    "bietthu": ("nha-6-biet-thu", "h", 64),
    "bike":    ("xe-1-xe-dap", "w", 56),
    "wave":    ("xe-2-xe-so", "w", 60),
    "scooter": ("xe-3-tay-ga", "w", 60),
    "sh":      ("xe-4-tay-ga-cao-cap", "w", 66),
    "ev":      ("xe-5-oto-dien", "w", 80),
    "sedan":   ("xe-6-sedan", "w", 106),
    "suv":     ("xe-7-suv", "w", 108),
    "super":   ("xe-8-sieu-xe", "w", 104),
}


def key(img):
    """RGBA: nền hồng tím → alpha 0 (cả viền khử răng cưa pha hồng)"""
    a = np.asarray(img.convert("RGB")).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (r > 150) & (b > 150) & (g < 110) & (np.abs(r - b) < 90) & ((r + b) / 2 - g > 110)
    rgba = np.dstack([a, np.where(bg, 0, 255)]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def fit(img, axis, size):
    rgba = key(img)
    box = rgba.getchannel("A").getbbox()
    rgba = rgba.crop(box)
    w, h = rgba.size
    k = (size * S) / (h if axis == "h" else w)
    tw, th = max(1, round(w * k)), max(1, round(h * k))
    rgb = rgba.convert("RGB").resize((tw, th), Image.BOX)
    alpha = rgba.getchannel("A").resize((tw, th), Image.BOX)
    rgb = rgb.quantize(colors=40, method=Image.Quantize.MEDIANCUT).convert("RGB")   # bỏ màu pha → mép sắc
    out = Image.new("RGBA", (tw, th))
    out.paste(rgb, (0, 0), alpha.point(lambda v: 255 if v >= 128 else 0))
    return out, box


def main():
    tiles, meta = [], {}
    for rid, (folder, axis, size) in ITEMS.items():
        day = SRC / folder / "ket-qua.png"
        if not day.exists():
            print("  thiếu", folder); continue
        im, box = fit(Image.open(day), axis, size)
        tiles.append((rid, "d", im))
        night = SRC / folder / "dem.png"
        if night.exists():
            # bản đêm là ảnh edit cùng khung → cắt ĐÚNG hộp của bản ngày rồi thu cùng cỡ (khỏi lệch khi đổi ngày/đêm)
            n = key(Image.open(night))
            if n.size == Image.open(day).size:
                n = n.crop(box)
                rgb = n.convert("RGB").resize(im.size, Image.BOX).quantize(colors=40, method=Image.Quantize.MEDIANCUT).convert("RGB")
                a = n.getchannel("A").resize(im.size, Image.BOX).point(lambda v: 255 if v >= 128 else 0)
                nim = Image.new("RGBA", im.size); nim.paste(rgb, (0, 0), a)
            else:
                nim, _ = fit(Image.open(night), axis, size)
            tiles.append((rid, "n", nim))
        print(f"  {rid:8} {im.size}")
    # xếp hàng: mỗi hàng tối đa 1024 px
    x = y = rowh = 0
    pos = []
    for rid, kind, im in tiles:
        if x + im.width > 1024:
            x, y, rowh = 0, y + rowh + 1, 0
        pos.append((rid, kind, im, x, y))
        x += im.width + 1
        rowh = max(rowh, im.height)
    sheet = Image.new("RGBA", (1024, y + rowh))
    for rid, kind, im, px, py in pos:
        sheet.paste(im, (px, py))
        m = meta.setdefault(rid, {})
        if kind == "d": m.update(x=px, y=py, w=im.width, h=im.height)
        else: m.update(nx=px, ny=py)
    sheet.save(REPO / "src/art/assets/taisan-v1.png")
    (REPO / "src/art/taisan-meta.js").write_text(
        "// SINH TỪ design/forge/build-tai-san.py — đừng sửa tay. Toạ độ (pixel thật) từng món trong taisan-v1.png;\n"
        "// nx / ny = bản ban đêm (thiếu thì runtime phủ tối bản ngày).\n"
        "const TAISAN_META = " + json.dumps(meta, separators=(",", ":")) + ";\n", encoding="utf-8")
    print("ok", sheet.size)


if __name__ == "__main__":
    main()
