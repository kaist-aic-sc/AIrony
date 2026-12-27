# Wanted Sans 에서 한국어 상용 글자(KS X 1001)만 남긴 파일(-ko)을 만든다. 이름은 바꾼다(OFL 글꼴의 조건)
#   python mkfont.py <WantedSans-ExtraBold.ttf 와 WantedSans-Medium.ttf 가 있는 폴더>
import sys, os
from fontTools import subset
from fontTools.ttLib import TTFont
out=os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../../../pencil/fonts')+'/'; ks=set()
for a in range(0xb0,0xc9):
    for b in range(0xa1,0xff):
        try: ks.add(ord(bytes([a,b]).decode('euc-kr')))
        except UnicodeDecodeError: pass
ks|=set(range(0x20,0x7f))|{ord(c) for c in '–—·•…“”‘’×→%~\u00a0\u2060⁠©'}; ks|=set(range(0x3131,0x3164))
for n,w in (('bold','ExtraBold'),('text','Medium')):
    f=TTFont(f'{sys.argv[1]}/WantedSans-{w}.ttf'); o=subset.Options(); o.flavor,o.hinting,o.desubroutinize,o.notdef_outline='woff2',False,True,True; o.layout_features,o.name_IDs=['kern','liga','calt','case','ccmp','locl'],[0,1,2,13,14]; s=subset.Subsetter(o); s.populate(unicodes=ks); s.subset(f)
    for r in f['name'].names:
        if r.nameID==1: r.string='AIrony Pencil'
    f.flavor='woff2'; p=f'{out}{n}-ko.woff2'; f.save(p); print(p,os.path.getsize(p)//1024,'KB',len(f.getBestCmap()))
