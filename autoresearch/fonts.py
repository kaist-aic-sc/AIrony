# 사이트의 글을 고친 뒤에 돌리면, 페이지에 쓰인 글자만 담은 글꼴 파일을 다시 만든다.
#   pip install fonttools brotli; python3 autoresearch/fonts.py .      (. 은 홈페이지. one 이나 site 도 된다)
# 돌리지 않아도 글은 제대로 보인다. 새 글자가 있으면 -ko 파일을 더 받아 오느라 조금 느려질 뿐이다.
import sys, os, glob
from fontTools import subset
from fontTools.ttLib import TTFont

site = sys.argv[1]
text = set(map(chr, range(0x20, 0x7f)))
for f in glob.glob(site + '/*.html') + glob.glob(site + '/*.js'):
    if os.path.basename(f) != 'content.js':  # 시안에만 나오는 글
        text |= set(open(f, encoding='utf8').read())
text |= set('월일화수목금토부터까지신청접수마감장소시상대상최우수장려만원진행중종료지금할있습니다받었되었주소를복사하지못했공유알림시작')  # config.js 를 채우면 나올 글자
text |= set('\u00a0\u2060')  # state.js 가 날짜를 붙일 때 쓰는, 눈에 보이지 않는 글자
text = {c for c in text if ord(c) >= 32}

for name in sorted(os.path.basename(f)[:-9] for f in glob.glob(site + '/fonts/*-ko.woff2')):
    font = TTFont(f'{site}/fonts/{name}-ko.woff2')
    lost = sorted(c for c in text - set(map(chr, font.getBestCmap())) if '가' <= c <= '힣')
    o = subset.Options()
    o.flavor, o.hinting, o.desubroutinize, o.notdef_outline = 'woff2', False, True, True
    o.layout_features, o.name_IDs = ['kern', 'liga', 'calt', 'case', 'ccmp', 'locl'], [0, 1, 2, 13, 14]
    s = subset.Subsetter(o)
    s.populate(unicodes=map(ord, text))
    s.subset(font)
    font.flavor = 'woff2'
    out = f'{site}/fonts/{name}.woff2'
    font.save(out)
    print(os.path.basename(out), f'{os.path.getsize(out) / 1024:.0f}KB', '글꼴에 없는 글자: ' + ''.join(lost) if lost else '')
