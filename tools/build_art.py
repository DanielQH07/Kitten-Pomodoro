"""Tách ảnh gốc trong tools/art/ thành các mảnh mà touch.js ghép lại (kitten2/assets/).
  hand.webp   7 dáng bàn tay xếp ngang: ngón duỗi -> co
  rod.webp    thân cần nằm ngang, đầu cần ở bên trái
  beads.webp  hai hạt ở cuối dây
  lure-c/l/r  chùm lông: buông thẳng / bạt sang trái / bạt sang phải; vòng khuyên nằm giữa cạnh trên
  ic-*.webp   biểu tượng nút (bàn tay, cần câu)
In ra điểm neo (tỉ lệ trong ảnh) để đối chiếu với touch.js. Chạy: python tools/build_art.py"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'tools' / 'art', ROOT / 'kitten2' / 'assets'
OUT.mkdir(exist_ok=True)


def load(name):
    """RGBA nhân sẵn alpha, 0..1: xoay / thu nhỏ không bị viền trắng."""
    a = np.asarray(Image.open(SRC / name).convert('RGBA'), np.float32) / 255
    a = a.copy(); a[..., 3] = np.clip((a[..., 3] - 0.03) / 0.95, 0, 1); a[..., :3] *= a[..., 3:]
    return a


def image(a):
    a = np.clip(a, 0, 1); al = a[..., 3:]; rgb = np.where(al > 1e-3, a[..., :3] / np.maximum(al, 1e-3), 0)
    return Image.fromarray((np.concatenate([rgb, al], -1) * 255 + 0.5).astype(np.uint8), 'RGBA')


def sample(a, x, y):
    h, w = a.shape[:2]; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    def at(yy, xx):
        ok = (xx >= 0) & (yy >= 0) & (xx < w) & (yy < h); return a[np.clip(yy, 0, h - 1), np.clip(xx, 0, w - 1)] * ok[..., None]
    return (at(y0, x0) * (1 - fx) + at(y0, x0 + 1) * fx) * (1 - fy) + (at(y0 + 1, x0) * (1 - fx) + at(y0 + 1, x0 + 1) * fx) * fy


def resize(a, w, h):
    return np.stack([np.asarray(Image.fromarray(a[..., c]).resize((w, h), Image.LANCZOS)) for c in range(4)], -1)


def save(a, name, q=88):
    p = OUT / name; image(a).save(p, 'WEBP', quality=q, method=6, alpha_quality=95); print(f'{name:14s} {a.shape[1]}x{a.shape[0]}  {p.stat().st_size // 1024} KB')


def crop(a, x0, y0, x1, y1): return a[y0:y1, x0:x1].copy()


smooth = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))

# ---------- bàn tay ----------
hand = resize(load('hand.webp'), 1000, 1000)
HX0, HY0, HX1, HY1 = 130, 130, 830, 910                                   # khung cắt (hệ 1000)
Y, X = np.mgrid[HY0:HY1, HX0:HX1].astype(np.float32)
c, side = np.array([393., 533.]), np.array([0.900, 0.436]); down = np.array([-side[1], side[0]])      # đường khớp ngón, hướng các ngón
s, t = (X - c[0]) * down[0] + (Y - c[1]) * down[1], (X - c[0]) * side[0] + (Y - c[1]) * side[1]
frames, FW = [], 316
FH = round(FW * (HY1 - HY0) / (HX1 - HX0))
for u in np.linspace(-1, 1, 7):
    w = smooth(s, -10, 350) * (1 - smooth(t, 192, 252))                    # chỉ các ngón dài, chừa ngón cái
    ang = np.radians(-9 * u) * w; ca, sa = np.cos(-ang), np.sin(-ang)
    st = s * (1 + 0.085 * u * w)                                           # co ngón: ngắn lại một chút
    s2, t2 = st * ca - 0 * sa, st * sa                                     # xoay quanh gốc từng ngón
    sx, sy = c[0] + side[0] * (t + t2) + down[0] * s2, c[1] + side[1] * (t + t2) + down[1] * s2
    frames.append(resize(sample(hand, sx, sy).astype(np.float32), FW, FH))
save(np.concatenate(frames, 1), 'hand.webp')
print('  neo hand', round((314 - HX0) / (HX1 - HX0), 3), round((812 - HY0) / (HY1 - HY0), 3))

# ---------- thân cần ----------
wand = load('wand.webp')
p0, p1 = np.array([524., 245.]), np.array([1712., 1722.])                  # đầu cần, cuối tay cầm (hệ 2000)
d = (p1 - p0) / np.hypot(*(p1 - p0)); n = np.array([-d[1], d[0]]); L = np.hypot(*(p1 - p0))
u0, u1, half = -40, L + 70, 100
Y, X = np.mgrid[-half:half, u0:int(u1)].astype(np.float32)
rod = sample(wand, p0[0] + d[0] * X + n[0] * Y, p0[1] + d[1] * X + n[1] * Y).astype(np.float32)
lim = np.where(X < 72, 34.5, np.where(X < 1270, 46, 99))                     # bỏ sợi dây dính vào đầu cần
rod *= np.clip(lim - np.abs(Y) + 1, 0, 1)[..., None]
RW = 720; RH = round(RW * rod.shape[0] / rod.shape[1]); save(resize(rod, RW, RH), 'rod.webp')
print('  neo rod', round(40 / rod.shape[1], 4), 0.5, ' dài/rộng', round(rod.shape[1] / rod.shape[0], 3))

# ---------- chùm lông ----------
ws = load('wand-set.webp'); K = 0.36
def lure(name, ring, box, clean=False):
    x0, y0, x1, y1 = box; a = crop(ws, *box)
    if clean: a[:278, :128] = 0; a[:278, 528:] = 0                         # lông của hai chùm bên lọt vào góc trên
    w, h = round((x1 - x0) * K), round((y1 - y0) * K); save(resize(a, w, h), name)
    print(f'  neo {name}', round((ring[0] - x0) / (x1 - x0), 4), round((ring[1] - y0) / (y1 - y0), 4), ' rộng/cao', w, h)
lure('lure-c.webp', (1000, 1020), (672, 982, 1330, 1812), True)
lure('lure-l.webp', (709, 776), (176, 730, 786, 1424))
lure('lure-r.webp', (1263, 777), (1215, 730, 1852, 1410))
bx = (966, 864, 1038, 988); b = crop(ws, *bx); save(resize(b, round(72 * K * 1.5), round(124 * K * 1.5)), 'beads.webp')

# ---------- biểu tượng nút ----------
def icon(a, box, name, size=144):
    x0, y0, x1, y1 = box; m = max(x1 - x0, y1 - y0); q = np.zeros((m, m, 4), np.float32); ox, oy = (m - (x1 - x0)) // 2, (m - (y1 - y0)) // 2
    q[oy:oy + y1 - y0, ox:ox + x1 - x0] = crop(a, *box); save(resize(q, size, size), name)
icon(hand, (185, 140, 815, 860), 'ic-hand.webp')
q = Image.new('RGBA', (288, 288)); r = image(resize(rod, 400, 58)).rotate(-52, Image.BICUBIC, expand=True); q.alpha_composite(r.crop((0, 0, 288, 288)), (14, 0) if r.width < 275 else (0, 0))
lu = Image.open(OUT / 'lure-c.webp').resize((182, 230), Image.LANCZOS); q.alpha_composite(lu.rotate(8, Image.BICUBIC, expand=True).crop((0, 0, 220, 260)), (0, 28))
q.resize((144, 144), Image.LANCZOS).save(OUT / 'ic-wand.webp', 'WEBP', quality=90, method=6)
