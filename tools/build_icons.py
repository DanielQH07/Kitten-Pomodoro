"""PNG do tools/build_icons.js chụp -> kitten2/assets/ic-<tên>.webp"""
import sys
from pathlib import Path
from PIL import Image
for f in sorted(Path(sys.argv[1]).glob('*.png')):
    im = Image.open(f).convert('RGBA').resize((128, 128), Image.LANCZOS)
    im.save(Path(__file__).resolve().parent.parent / 'kitten2' / 'assets' / f'ic-{f.stem}.webp', 'WEBP', quality=90, method=6)
