# 연필에 찍힌 글자. 가운데 큰 'AI' (I 는 위아래 가로획). 흑백 그림: 흰색이 찍힌 자리
import sys
from PIL import Image, ImageDraw, ImageFont
def ai(h, wide=1.62, th=.2, gap=.05, font='fonts/a900.ttf'):
    f=ImageFont.truetype(font,int(h/.7)); A=f.getbbox('A',anchor='ls'); I=f.getbbox('I',anchor='ls'); up=-I[1]; t=round(up*th); aw=f.getlength('A'); iw=(I[2]-I[0])*wide; q=aw+up*gap; w=int(q+iw)+4
    im=Image.new('L',(w,up),0); d=ImageDraw.Draw(im); d.text((0,up),'A',font=f,fill=255,anchor='ls'); d.text((q+(iw-(I[2]-I[0]))/2-I[0],up),'I',font=f,fill=255,anchor='ls'); d.rectangle([q,0,q+iw,t],fill=255); d.rectangle([q,up-t,q+iw,up],fill=255); return im
if __name__=='__main__':
    a=ai(400); W,H=a.size; im=Image.new('L',(W+80,H+80),0); im.paste(a,(40,40)); im.save('out/ai.png'); print(im.size)
