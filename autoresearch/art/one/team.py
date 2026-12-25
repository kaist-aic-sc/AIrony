# 바닥을 페이지의 바탕색과 똑같이 맞춰 저장한다: team.py <그림.ppm> <빈 바닥.ppm> <WxH> <빈 바닥 WxH> <출력.png> [바탕색]
import sys, numpy as np; from PIL import Image
f, e, z, ez, o = sys.argv[1:6]; col = sys.argv[6] if len(sys.argv) > 6 else 'ffffff'; P = np.array([int(col[i:i + 2], 16) for i in (0, 2, 4)]) / 255; W, H = map(int, z.split('x')); w, h = map(int, ez.split('x'))
lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4); enc = lambda x: np.where(x <= .0031308, 12.92 * x, 1.055 * np.power(np.maximum(x, 1e-9), 1 / 2.4) - .055); P = lin(P)
def load(p, H, W):   # 빛이 센 구석에서는 빨강만 1.8 에 걸려 색이 틀어진다. 바닥색인 곳은 초록과 파랑으로 되살린다
    a = lin(np.fromfile(p + '.f32', np.float32).reshape(H, W, 3)); k = (a[..., 0] > 1.6) & (np.abs(a[..., 1] / np.maximum(a[..., 2], 1e-6) / (P[1] / P[2]) - 1) < .07); a[..., 0] = np.where(k, np.maximum(a[..., 0], a[..., 1:].mean(-1) * P[0] / P[1:].mean()), a[..., 0]); return a
a, b = load(f, H, W), load(e, h, w); T = [(i, k) for i in range(5) for k in range(5 - i)]
yy, xx = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]; A = np.stack([xx ** i * yy ** k for i, k in T], -1).reshape(-1, len(T)); c = np.linalg.lstsq(A, np.log((b * P).sum(-1) / (P * P).sum()).ravel(), rcond=None)[0]
yy, xx = np.meshgrid(np.linspace(-1, 1, H), np.linspace(-1, 1, W), indexing='ij'); L = np.exp(sum(xx ** i * yy ** k * c[n] for n, (i, k) in enumerate(T)))[..., None]   # 바닥 색을 빼고 남는 빛의 세기
x = a / L; r = x / P; q = np.clip(1 - np.abs(r / np.maximum(r.mean(-1, keepdims=True), 1e-6) - 1).max(-1, keepdims=True) / .06, 0, 1)   # 바닥인 곳
x = x * (1 - q) + np.clip(r.mean(-1, keepdims=True) / .985, 0, 1) * P * q; y = enc(np.clip(x, 0, 1)); t = enc(P); w = np.clip(1 - (np.abs(y - t).max(-1, keepdims=True) - .01) / .02, 0, 1)
s = lambda v: v * v * (3 - 2 * v); v = np.arange(H) / H; w = np.maximum(w, 1 - np.minimum(s(np.clip(v / .062, 0, 1)), s(np.clip((1 - v) / .03, 0, 1)))[:, None, None])   # 위아래 끝은 바탕색으로 스며들게 해서 그림자가 잘린 자국을 없앤다
y = y * (1 - w) + t * w; im = Image.fromarray((np.clip(y, 0, 1) * 255 + .5).astype('uint8')); im.save(o); print(o, [('%02x%02x%02x' % im.getpixel(p)) for p in ((3, 3), (W - 4, 3), (3, H - 4), (W - 4, H - 4), (W // 2, 3), (W - 20, int(H * .93)))])
