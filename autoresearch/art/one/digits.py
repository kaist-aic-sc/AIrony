# 숫자 모형의 틀: digits.py <글꼴> <출력.pgm> 줄...     예) 2+2 =5
import sys; from PIL import Image, ImageDraw, ImageFont
font, out, lines = sys.argv[1], sys.argv[2], sys.argv[3:]; N = 1536; size = 780 if len(lines) > 1 else 1780; lead = 150
i = Image.new('L', (N, N)); d = ImageDraw.Draw(i); f = ImageFont.truetype(font, size); H = -f.getbbox(lines[0], anchor='ls')[1]; y = (N - H * len(lines) - lead * (len(lines) - 1)) / 2 + H; ls = -.02 * size
for t in lines:
    x = (N - sum(f.getlength(c) for c in t) - ls * (len(t) - 1)) / 2
    for c in t: d.text((x, y), c, font=f, fill=255, anchor='ls'); x += f.getlength(c) + ls
    y += H + lead
i.save(out)
