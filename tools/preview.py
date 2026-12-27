"""Downscale a capture for eye-checking, and report mean luminance so a black frame is caught."""
import sys
from PIL import Image, ImageStat

src, dst, width = sys.argv[1], sys.argv[2], int(sys.argv[3])
quality = int(sys.argv[4]) if len(sys.argv) > 4 else 88
im = Image.open(src).convert('RGB')
small = im.resize((width, round(width * im.height / im.width)), Image.LANCZOS)
small.save(dst, 'JPEG', quality=quality)
stat = ImageStat.Stat(im.convert('L'))
print(f'{src} {im.width}x{im.height} mean_luma={stat.mean[0]:.1f} -> {dst} {small.width}x{small.height}')
