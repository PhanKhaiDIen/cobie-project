"""Ghép 10 tư thế của một giới thành 1 ảnh soát: python contact.py male|female"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

who = sys.argv[1]
root = Path(__file__).parent / "poses"
dirs = sorted(d for d in root.glob(f"{who}-*") if d.is_dir())
cell = 256
sheet = Image.new("RGB", (cell * 5, (cell + 16) * 2), (40, 40, 40))
draw = ImageDraw.Draw(sheet)
for i, d in enumerate(dirs):
    img = Image.open(d / "takes" / "take-01" / "generated.png").convert("RGB")
    img.thumbnail((cell, cell))
    x, y = (i % 5) * cell, (i // 5) * (cell + 16)
    sheet.paste(img, (x, y + 16))
    draw.text((x + 4, y + 2), d.name, fill=(255, 255, 255))
out = root / f"{who}-contact.png"
sheet.save(out)
print(out)
