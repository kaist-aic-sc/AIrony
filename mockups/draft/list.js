// 따로 만든 초안. 한 폴더가 한 페이지이고, main.js 가 목록의 아래 칸에 넣고 iframe 으로 연다.
// also: 1 은 바로 앞 시안과 같은 생각을 다르게 만든 판이다. 목록에서는 앞 시안 밑에 작은 그림으로 나온다.
const page = (id, name, idea, tone, src = `draft/${id}/`) => ({ id, name, idea, tone, page: src }), also = (id, name, src) => ({ ...page(id, name, '', '', src), also: 1 });
export default [
  page('block', '돌리면 바뀌는 글자', '앞에서 보면 ‘문제’, 돌려서 보면 ‘해답’으로 읽히는 입체 글자', '주황'),
  page('pieces', '조각 글자', '‘문제’를 이루는 조각 열다섯 개를 옮기면 ‘해답’이 되는 글자', '초록'),
  page('strip', '글자 띠', '문제를 따라가면 해답이 나오는 뫼비우스 띠', '분홍'),
  page('box', '끄는 상자', '이름의 I를 켜면 상자에서 손이 나와 도로 끄는 장난감', '하늘색'),
  page('photos', '사진 고르기', '여덟 칸에서 AI가 만든 문제를 고르는 첫 화면', '화이트'),
  also('photos2', '사진 고르기, 큰 사진'),
  page('letters', '긴 이름', '이름을 세로로 길게 늘여 화면의 절반을 채운 첫 화면', '화이트'),
  also('letters2', '긴 이름, 사진 없음'),
  page('wrong', '틀린 말 고치기', '틀린 말을 누르면 바른 말로 고쳐 쓰는 문장', '노랑'),
  also('wrong2', '틀린 말 고치기, 색칠한 본문'),
  also('wrong3', '틀린 말 고치기, 제목까지'),
  page('tiles', '세 칸 문장', '문장을 세 칸에 크게 쓰고 틀린 칸을 고르게 하는 첫 화면', '노랑'),
  also('tiles-pink', '세 칸 문장, 분홍', 'draft/tiles/?c=pink'),
  also('tiles-orange', '세 칸 문장, 주황', 'draft/tiles/?c=orange'),
  also('tiles-mint', '세 칸 문장, 민트', 'draft/tiles/?c=mint'),
  also('tiles2', '세 칸 문장, 넓은 이름'),
  page('king', '노트북 든 세종대왕', '틀린 말을 고치면 들고 있던 노트북이 훈민정음으로 바뀌는 세종대왕', '노랑'),
  also('king2', '노트북 든 세종대왕, 크게'),
  page('robot', '거짓말하는 로봇', '‘AI는 거짓말을 못한다.’라고 말하면서 코가 자라는 로봇. 지금 /site/에 있는 페이지', '노랑', '../site/'),
  also('robot2', '거짓말하는 로봇, 빨강'),
  also('robot3', '거짓말하는 로봇, 고개 든 판'),
  also('robot4', '거짓말하는 로봇, 상반신'),
  page('bent', '휘어진 연필', '둥글게 휘어 한쪽 끝으로 ‘문제’를 쓰고 다른 쪽 끝으로 지우는 연필. 홈페이지에 처음 쓰던 첫 화면', '화이트'),
];
