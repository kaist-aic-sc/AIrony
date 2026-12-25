# 바탕을 정확한 한 가지 색으로 고른다: fin.py <그림.ppm> <빈 바탕.ppm> <WxH> <빈 바탕 WxH> <색> <출력> [webp 품질]
import sys, numpy as np; from PIL import Image
f, e, z, ez, col, out = sys.argv[1:7]; W, H = map(int, z.split('x')); w, h = map(int, ez.split('x'))
lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4); enc = lambda x: np.where(x <= .0031308, 12.92 * x, 1.055 * np.power(np.maximum(x, 1e-9), 1 / 2.4) - .055)
a = lin(np.fromfile(f + '.f32', np.float32).reshape(H, W, 3)); b = lin(np.fromfile(e + '.f32', np.float32).reshape(h, w, 3))
# 빈 바탕의 밝기를 매끈한 곡면으로 맞춘다
yy, xx = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]; T = [(i, k) for i in range(6) for k in range(6 - i)]; A = np.stack([xx ** i * yy ** k for i, k in T], -1).reshape(-1, len(T)); c = np.linalg.lstsq(A, b.reshape(-1, 3), rcond=None)[0]
yy, xx = np.meshgrid(np.linspace(-1, 1, H), np.linspace(-1, 1, W), indexing='ij'); le = np.maximum(sum((xx ** i * yy ** k)[..., None] * c[n] for n, (i, k) in enumerate(T)), 1e-4)
t = np.array([int(col[i:i + 2], 16) for i in (0, 2, 4)]) / 255; lt = lin(t); k = int(np.argmax(lt)); g = (lt[k] / le[..., k])[..., None]
x = a * g; bg = le * g; wh = (x.min(-1, keepdims=True) / np.maximum(x.max(-1, keepdims=True), 1e-4)); x = x * (1 - .2 * np.clip((wh - .3) / .4, 0, 1))   # 흰 물건은 하얗게 날아가지 않게 누른다
d = np.clip(1 - np.abs(enc(np.clip(x, 0, 1)) - enc(np.clip(bg, 0, 1))).max(-1) / .34, 0, 1)[..., None]
x = x + (lt - bg) * d * (x.sum(-1, keepdims=True) / bg.sum(-1, keepdims=True)).clip(0, 1)
y = enc(np.clip(x, 0, 1)); w_ = np.clip(1 - (np.abs(y - t).max(-1) - .012) / .02, 0, 1)[..., None]; y = y * (1 - w_) + t * w_
# 맨 윗줄은 글이 놓인 칸의 색과 이어져야 한다. 옅은 그늘이 남아 있으면 위로 갈수록 바탕색으로 녹인다
m = np.clip(1 - np.arange(H) / (H * .12), 0, 1)[:, None] ** .7 * np.clip(1 - (np.abs(y - t).max(-1) - .03) / .03, 0, 1); y = y * (1 - m[..., None]) + t * m[..., None]
im = Image.fromarray((np.clip(y, 0, 1) * 255 + .5).astype('uint8')); q = int(sys.argv[7]) if len(sys.argv) > 7 else 88; im.save(out, **(dict(quality=q, method=6) if out.endswith('webp') else {})); print(out, [('%02x%02x%02x' % im.getpixel(p)) for p in ((3, 3), (W - 4, 3), (3, H - 4), (W - 4, H - 4))])
