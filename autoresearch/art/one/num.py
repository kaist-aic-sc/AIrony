# 큰 숫자 하나의 틀: num.py 30 200 n30
import sys, json; from PIL import Image, ImageDraw, ImageFont
s, Z, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]; px = Z * 2; f = ImageFont.truetype('big.otf', int(px)); pad = .35; ls = -.045 * px
b = [f.getbbox(c, anchor='ls') for c in s]; x = [0]; [x.append(x[-1] + f.getlength(c) + ls) for c in s]; l = b[0][0]; r = x[len(s) - 1] + b[-1][2]; t = min(q[1] for q in b); d = max(q[3] for q in b)
W, H = (r - l) / px, (d - t) / px; w, h = round((W + 2 * pad) * px), round((H + 2 * pad) * px); i = Image.new('L', (w, h)); g = ImageDraw.Draw(i)
for c, a in zip(s, x): g.text((pad * px - l + a, pad * px - t), c, font=f, fill=255, anchor='ls')
i.save(out + '-ai.png'); Image.new('L', (w, h)).save(out + '-tx.png'); json.dump(dict(W=W, H=H, c1=-9, c2=9, pad=pad, w=w // 2, h=h // 2, z=Z), open(out + '.json', 'w')); print(s, round(W, 3), round(H, 3))
