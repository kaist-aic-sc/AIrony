# 광선으로 그린 값을 투명 그림(글자 + 그림자)으로 바꾼다: lock_out.py <틀.json> <값.f32> <가로> <세로> <출력.png> [잡티 줄이기]
import sys, json, numpy as np; from PIL import Image
j = json.load(open(sys.argv[1])); W, H = int(sys.argv[3]), int(sys.argv[4]); a = np.fromfile(sys.argv[2], np.float32).reshape(H, W, 8); s = float(sys.argv[6]) if len(sys.argv) > 6 else 0
enc = lambda x: np.where(x <= .0031308, 12.92 * x, 1.055 * np.power(np.maximum(x, 1e-9), 1 / 2.4) - .055)
def blur(a, w, s):                      # 가려진 화소를 뺀 가우시안
    r = max(1, int(3 * s)); k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s)).astype(np.float32); k /= k.sum()
    def c(x, ax): return np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, mode='edge'), k, 'valid'), ax, x)
    n = c(c(a * w, 0), 1); d = c(c(w, 0), 1); return n / np.maximum(d, 1e-6)
cov, fw = a[..., 3], a[..., 7]; fl = a[..., 4:7].mean(-1)
if s: g = blur(fl, fw, s); fl = np.where(fw > 0, g, 0)
E = np.fromfile(sys.argv[2] + '.e', np.float32).reshape(-1, 100, 8)[..., 4:7].mean(-1)              # 아무것도 없는 바닥의 밝기
yy, xx = np.mgrid[-1:1:E.shape[0] * 1j, -1:1:100j]; A = np.stack([xx**i * yy**k for i in range(5) for k in range(5 - i)], -1).reshape(-1, 15); co = np.linalg.lstsq(A, E.ravel(), rcond=None)[0]
yy, xx = np.meshgrid(np.linspace(-1, 1, H), np.linspace(-1, 1, W), indexing='ij'); e0 = sum(co[n] * xx**i * yy**k for n, (i, k) in enumerate((i, k) for i in range(5) for k in range(5 - i))); ratio = np.clip(fl / e0, 0, 1); ratio = np.clip((ratio - .0) / .985, 0, 1)
print('바탕 밝기', float(e0.mean()), '모서리 비율', [round(float(ratio[y, x]), 3) for y, x in ((4, 4), (4, -5), (-5, 4), (-5, -5))])
sh = 1 - np.power(np.maximum(ratio, 1e-6), 1 / 2.2)                                  # 바탕 위에 덮을 그림자(짙은 보라)의 진하기
sh = np.clip((sh - .015) / .985, 0, 1); q = .12 * W / (j['W'] + 2 * j['pad']); yy, xx = np.mgrid[0:H, 0:W]; sh = sh * np.clip(np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)) / q, 0, 1)   # 가장자리는 완전히 투명하게 사라진다
c = a[..., :3] / np.maximum(cov, 1e-6)[..., None] / (float(e0.mean()) * .86); c = enc(np.clip(c, 0, 1)); al = cov + sh * (1 - cov); tint = np.array([26, 0, 46]) / 255; rgb = (c * cov[..., None] + tint * (sh * (1 - cov))[..., None]) / np.maximum(al, 1e-6)[..., None]
o = np.dstack([rgb, al]); Image.fromarray((np.clip(o, 0, 1) * 255 + .5).astype('uint8'), 'RGBA').save(sys.argv[5])
