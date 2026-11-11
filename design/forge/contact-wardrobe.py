"""Ghép ảnh soát biến thể: python contact-wardrobe.py <glob trong wardrobe/> <ra.png> [cột]"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
root = Path(__file__).parent / "wardrobe"
dirs = sorted(d for d in root.glob(sys.argv[1]) if (d / "takes/take-01/generated.png").exists())
cols, cell = int(sys.argv[3]) if len(sys.argv) > 3 else 10, 200
rows = (len(dirs) + cols - 1) // cols
sheet = Image.new("RGB", (cols * cell, rows * (cell + 14)), (40, 40, 40))
dr = ImageDraw.Draw(sheet)
for i, d in enumerate(dirs):
    im = Image.open(d / "takes/take-01/generated.png").convert("RGB"); im.thumbnail((cell, cell))
    x, y = (i % cols) * cell, (i // cols) * (cell + 14)
    sheet.paste(im, (x, y + 14)); dr.text((x + 3, y + 1), d.name, fill=(255, 255, 255))
sheet.save(Path(__file__).parent / "build" / sys.argv[2]); print(len(dirs))
