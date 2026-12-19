"""Split a full-page screenshot into scaled tiles for review: python qa/tiles.py in.png out_prefix [tile_h] [scale]"""
import sys
from PIL import Image
im = Image.open(sys.argv[1]); th = int(sys.argv[3]) if len(sys.argv) > 3 else 1800; sc = float(sys.argv[4]) if len(sys.argv) > 4 else 0.5
for i, y in enumerate(range(0, im.height, th)):
    t = im.crop((0, y, im.width, min(y + th, im.height)))
    t.resize((int(t.width * sc), int(t.height * sc))).save(f"{sys.argv[2]}-{i}.jpg", quality=80)
    print(f"{sys.argv[2]}-{i}.jpg")
