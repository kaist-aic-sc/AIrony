// 세종대왕 모형을 그리는 경로 추적기. 외부 모델이나 사진은 쓰지 않는다.
//   render.sh 가 부른다: ./king <0 노트북, 1 책과 웃는 얼굴> <크기> <표본 수> 출력.ppm [글자.pgm] [잡티 줄이기 세기]
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <cstring>
using namespace std;
struct V { float x, y, z; };
static inline V v3(float a, float b, float c) { return {a, b, c}; }
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline V operator*(V a, float b) { return {a.x * b, a.y * b, a.z * b}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V nrm(V a) { return a * (1.f / len(a)); }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
static inline float smin(float a, float b, float k) { float h = fmaxf(k - fabsf(a - b), 0) / k; return fminf(a, b) - h * h * k * .25f; }
static inline float smax(float a, float b, float k) { return -smin(-a, -b, k); }
static inline float sstep(float a, float b, float x) { x = clampf((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
struct R { unsigned long long s; float f() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return (s >> 40) * (1.f / 16777216.f); } };
static float hsh(float n) { float x = sinf(n * 127.1f + 3.7f) * 43758.5453f; return x - floorf(x); }

static float sph(V p, float r) { return len(p) - r; }
static float ell(V p, V r) { V a = {p.x / r.x, p.y / r.y, p.z / r.z}, b = {a.x / r.x, a.y / r.y, a.z / r.z}; float k = len(a), g = len(b); return g < 1e-5f ? -fminf(r.x, fminf(r.y, r.z)) : k * (k - 1) / g; }
static float box(V p, V b, float r) { V q = {fabsf(p.x) - b.x + r, fabsf(p.y) - b.y + r, fabsf(p.z) - b.z + r}; return len({fmaxf(q.x, 0), fmaxf(q.y, 0), fmaxf(q.z, 0)}) + fminf(fmaxf(q.x, fmaxf(q.y, q.z)), 0) - r; }
static float cap(V p, V a, V b, float r0, float r1) { V pa = p - a, ba = b - a; float h = clampf(dot(pa, ba) / dot(ba, ba), 0, 1); return len(pa - ba * h) - mixf(r0, r1, h); }
static V rotX(V p, float a) { float c = cosf(a), s = sinf(a); return {p.x, c * p.y - s * p.z, s * p.y + c * p.z}; }
static V rotY(V p, float a) { float c = cosf(a), s = sinf(a); return {c * p.x + s * p.z, p.y, -s * p.x + c * p.z}; }
static V rotZ(V p, float a) { float c = cosf(a), s = sinf(a); return {c * p.x - s * p.y, s * p.x + c * p.y, p.z}; }

// ---------- 글자 ----------
static int GN = 0; static vector<float> G;
static void edt(vector<float>& f, int n) { vector<float> d(n), z(n + 1), g(n); vector<int> v(n); auto run = [&](int o, int st) { for (int i = 0; i < n; i++) g[i] = f[o + i * st]; int k = 0; v[0] = 0; z[0] = -1e20f; z[1] = 1e20f; for (int q = 1; q < n; q++) { float s; for (;;) { s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2.f * q - 2 * v[k]); if (s <= z[k] && k > 0) k--; else break; } k++; v[k] = q; z[k] = s; z[k + 1] = 1e20f; } k = 0; for (int q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + g[v[k]]; } for (int i = 0; i < n; i++) f[o + i * st] = d[i]; }; for (int i = 0; i < n; i++) run(i, n); for (int i = 0; i < n; i++) run(i * n, 1); }
static void loadGlyph(const char* p) { FILE* f = fopen(p, "rb"); int w, h, m; if (!f || fscanf(f, "P5 %d %d %d", &w, &h, &m) != 3) exit(2); fgetc(f); vector<unsigned char> b(w * h); if (!fread(b.data(), 1, w * h, f)) exit(2); fclose(f); GN = w; vector<float> a(w * w), c(w * w); for (int i = 0; i < w * w; i++) { a[i] = b[i] > 127 ? 0 : 1e9f; c[i] = b[i] > 127 ? 1e9f : 0; } edt(a, w); edt(c, w); G.resize(w * w); for (int i = 0; i < w * w; i++) G[i] = (sqrtf(a[i]) - sqrtf(c[i])) / w; }
// 가로세로 1짜리 판 위의 글자까지 거리
static float glyph(float u, float v) { float cu = clampf(u, 0, .9999f), cv = clampf(v, 0, .9999f), x = cu * (GN - 1), y = cv * (GN - 1); int i = x, j = y; float a = x - i, b = y - j; auto g = [&](int i, int j) { return G[min(j, GN - 1) * GN + min(i, GN - 1)]; }; float d = mixf(mixf(g(i, j), g(i + 1, j), a), mixf(g(i, j + 1), g(i + 1, j + 1), a), b); return d + hypotf(u - cu, v - cv); }

// ---------- 사람 머리 ----------
static float egg(V p) { float d = ell(p - v3(0, .38f, -.12f), v3(.76f, .82f, .92f)); d = smin(d, ell(p - v3(0, -.2f, .16f), v3(.6f, .84f, .66f)), .25f); return smin(d, sph(p - v3(0, -.78f, .4f), .22f), .35f); }
static float neck(V p) { return cap(p, v3(0, -.8f, -.2f), v3(0, -2.6f, -.42f), .4f, .5f); }
static float face(V p) {
  V q = {fabsf(p.x), p.y, p.z}; float d = egg(p);
  d = smin(d, sph(q - v3(.33f, -.16f, .52f), .2f), .3f);
  d = smax(d, -sph(q - v3(.29f, .1f, 1.0f), .2f), .22f);
  d = smin(d, cap(q, v3(-.02f, .28f, .71f), v3(.46f, .27f, .56f), .06f, .03f), .24f);
  float eye = ell(q - v3(.285f, .065f, .6f), v3(.185f, .15f, .19f)); d = smin(d, eye, .05f);
  d = smax(d, -cap(q, v3(.19f, -.012f, .775f), v3(.29f, -.035f, .785f), .004f, .012f), .025f); d = smax(d, -cap(q, v3(.29f, -.035f, .785f), v3(.41f, -.015f, .72f), .012f, .006f), .025f);
  d = smin(d, cap(p, v3(0, .2f, .73f), v3(0, -.15f, .975f), .06f, .078f), .16f);
  d = smin(d, sph(q - v3(.088f, -.185f, .87f), .062f), .07f);
  d = smax(d, -sph(q - v3(.05f, -.25f, .93f), .026f), .04f);
  d = smin(d, ell(p - v3(0, -.48f, .56f), v3(.32f, .22f, .25f)), .18f);
  float up = cap(q, v3(.045f, -.425f, .83f), v3(.235f, -.475f, .7f), .05f, .012f), lo = cap(q, v3(0, -.545f, .815f), v3(.17f, -.51f, .735f), .062f, .02f);
  d = smin(d, up, .05f); d = smin(d, lo, .05f); d = smax(d, -cap(q, v3(0, -.48f, .895f), v3(.21f, -.483f, .775f), .008f, .004f), .03f);
  d = smax(d, -cap(p, v3(0, -.3f, .95f), v3(0, -.37f, .905f), .014f, .02f), .05f);
  d = smin(d, sph(p - v3(0, -.82f, .56f), .13f), .22f);
  return d;
}
static float ears(V p) { V q = {fabsf(p.x), p.y, p.z}; q = q - v3(.74f, .02f, -.08f); q = rotY(q, .45f); float d = ell(q, v3(.075f, .24f, .15f)); return smax(d, -ell(q - v3(.06f, .02f, .02f), v3(.05f, .16f, .09f)), .05f); }


enum { HAND, SKIN, HAIR, ROBE, GOLD, WHITE, HAT, METAL, SCREEN, COVER, PAGE, BACK, BLUE, RED, DARK, THRONE };
struct H { float d; int m; };
static int S = 0; static V BG = {.96f, .635f, .004f}; static bool EMPTY = false; static int HANDS = 0; static float WAVE = 0; static bool getenv_calm = false; /* HANDS 1: 흔드는 손을 빼고, 2: 흔드는 손만 */ static float TURN = .22f;
static inline H un(H a, H b) { return a.d < b.d ? a : b; }
static float tor(V p, float R0, float r) { return hypotf(hypotf(p.x, p.z) - R0, p.y) - r; }

// 익선관: 앞이 낮고 뒤가 높은 두 단, 뒤에 곧게 선 날개 둘
static float hat(V p) {
  float a = ell(p - v3(0, .44f, -.13f), v3(.85f, .84f, 1.f)); a = smax(a, .36f + .17f * p.z - p.y, .05f);
  float b = ell(p - v3(0, .98f, -.42f), v3(.66f, .82f, .6f)); b = smax(b, .5f - p.y, .05f); a = smin(a, b, .09f);
  V q = {fabsf(p.x), p.y, p.z}; V w = rotZ(q - v3(.33f, 1.72f, -.95f), .2f); w = rotY(w, .25f); return smin(a, ell(w, v3(.21f, .56f, .055f)), .05f);
}
static float cap3(V p, V a, V b, V c, float r0, float r1, float r2, float k) { return smin(cap(p, a, b, r0, r1), cap(p, b, c, r1, r2), k); }
static float beard(V p) {
  V q = {fabsf(p.x), p.y, p.z};
  float d = ell(p - v3(0, -.98f, .66f), v3(.25f, .36f, .16f)); d = smin(d, cap(p, v3(0, -1.15f, .7f), v3(0, -1.72f, .84f), .13f, .02f), .16f);
  d = smin(d, cap(q, v3(.68f, -.2f, .02f), v3(.56f, -.55f, .28f), .035f, .06f), .06f); d = smin(d, cap(q, v3(.56f, -.55f, .28f), v3(.22f, -.93f, .6f), .06f, .09f), .1f);
  if (S == 1 && !getenv_calm) { float m = cap3(q, v3(.035f, -.355f, .925f), v3(.21f, -.385f, .85f), v3(.38f, -.47f, .715f), .036f, .043f, .032f, .08f); return fminf(d, smin(m, cap(q, v3(.38f, -.47f, .715f), v3(.52f, -.44f, .56f), .03f, .008f), .06f)); }
  float m = cap(q, v3(.035f, -.355f, .925f), v3(.2f, -.39f, .85f), .036f, .042f); m = smin(m, cap(q, v3(.2f, -.39f, .85f), v3(.35f, -.53f, .72f), .04f, .03f), .08f); m = smin(m, cap(q, v3(.35f, -.53f, .72f), v3(.4f, -.76f, .61f), .03f, .006f), .08f);
  return fminf(d, m);
}
// 책을 들었을 때(S == 1)는 웃는 얼굴이다: 눈은 위로 굽은 활, 눈썹은 높이
static float brow(V p) { V q = {fabsf(p.x), p.y, p.z};
  if (S == 1 && !getenv_calm) { float d = cap3(q, v3(.14f, .355f, .835f), v3(.31f, .402f, .768f), v3(.5f, .315f, .62f), .03f, .04f, .014f, .1f);
    float dx = q.x - .285f, dy = q.y - .002f, a = atan2f(dy, dx); a = a < -1.5708f ? 3.0f : fminf(fmaxf(a, .14f), 3.0f); float ex = .092f * cosf(a), ey = .098f * sinf(a), u = ex / .185f, w = (ey - .063f) / .15f;
    V n = {.285f + ex, .002f + ey, .612f + .19f * sqrtf(fmaxf(0, 1 - u * u - w * w))}; float e = len(q - n) - (.016f + .013f * sinf(a)); return fminf(d, e); }
  float d = smin(cap(q, v3(.15f, .335f, .835f), v3(.31f, .35f, .775f), .03f, .042f), cap(q, v3(.31f, .35f, .775f), v3(.5f, .26f, .62f), .042f, .014f), .08f); return fminf(d, ell(q - v3(.285f, .035f, .795f), v3(.062f, .078f, .035f))); }
static const V A1 = {1.0f, -1.9f, -.38f}, B1 = {1.78f, -3.15f, .05f}, C1 = {1.86f, -2.92f, 1.18f}; // 책이나 노트북을 받친 팔
static const V A2 = {-1.0f, -1.9f, -.38f}, B2 = {-1.98f, -3.0f, .15f}, C2 = {-2.0f, -2.15f, .95f}; // 든 손
static float sleeve(V p, V a, V b, V c, float drop) { V d = nrm(c - b); float s = smin(cap(p, a, b, .46f, .44f), cap(p, b, c, .44f, .5f), .22f); s = smin(s, ell(p - (b * .45f + c * .55f - v3(0, drop, 0)), v3(.36f, .78f, .5f)), .35f); s = smax(s, dot(p - c, d) - .02f, .06f); return smax(s, -cap(p, c - d * .12f, c + d * .6f, .37f, .42f), .05f); }
static float fingers(V p, V base, V up, V side, V bend, float L) { float d = 1e9f; static const float l[4] = {.86f, 1, .95f, .78f}; for (int i = 0; i < 4; i++) { V a = base + side * ((i - 1.5f) * .118f), m = a + up * (L * .55f * l[i]), e = m + nrm(up + bend) * (L * .5f * l[i]); d = fminf(d, smin(cap(p, a, m, .064f, .058f), cap(p, m, e, .058f, .046f), .02f)); } return d; }
static V LO = {1.92f, -2.38f, 1.72f}; // 노트북이나 책의 가운데
static V loc(V p) { return rotX(rotY(p - LO, .30f), -.16f); }
static float tex(int k, float u, float v) { if (u < 0 || v < 0 || u > 1 || v > 1) return 1; return glyph((u + (k & 1)) * .5f, (v + (k >> 1)) * .5f); }
static H king(V p) {
  H h = {1e9f, 0}; const V p0 = p;
  if (p.y > -2.3f) { float f = len(p - v3(0, .3f, 0)); if (f > 2.75f) h = un(h, {f - 2.4f, SKIN}); else { V n = {p.x, p.y, p.z};
    h = un(h, {smin(smin(face(n), ears(n), .05f), cap(n, v3(0, -.7f, -.2f), v3(0, -1.4f, -.3f), .4f, .4f), .15f), SKIN}); h = un(h, {beard(n), HAIR}); h = un(h, {brow(n), HAIR}); h = un(h, {hat(n), HAT}); } }
  // 곤룡포
  p.y -= .42f;
  float t = ell(p - v3(0, -2.3f, -.45f), v3(1.22f, 1.f, .78f)); t = smin(t, cap(p, v3(-.8f, -1.86f, -.42f), v3(.8f, -1.86f, -.42f), .42f, .42f), .35f); t = smin(t, ell(p - v3(0, -3.3f, -.2f), v3(1.3f, 1.15f, 1.f)), .5f);
  t = smin(t, ell(p - v3(0, -4.45f, .75f), v3(2.05f, .85f, 1.5f)), .6f); V c = rotX(p - v3(0, -1.36f, -.2f), .3f); t = smax(t, -cap(c, v3(0, -.1f, 0), v3(0, 1.f, 0), .44f, .5f), .05f);
  t = smin(t, sleeve(p, A1, B1, C1, .55f), .16f); t = smin(t, sleeve(p, A2, B2, C2, .5f), .16f);
  int m = ROBE; float r = hypotf(p.x, (p.y + 2.5f) * 1.02f); if (p.z > .1f && r < .6f && fabsf(p.x) < .7f) m = tex(2, p.x / 1.2f + .5f, .5f - (p.y + 2.5f) * 1.02f / 1.2f) < 0 ? GOLD : ROBE;
  if (hypotf(c.x, c.z) < .55f && c.y > -.46f) m = WHITE;
  h = un(h, {t, m});
  { float b = ell(p - v3(0, -3.3f, -.2f), v3(1.345f, 1.2f, 1.045f)); b = fmaxf(b, fabsf(p.y + 3.32f) - .13f); float a = atan2f(p.x, p.z + .2f) * 3.3f; h = un(h, {b - .015f, fabsf(a - roundf(a)) < .4f && fabsf(p.y + 3.32f) < .095f ? WHITE : DARK}); } // 옥대
  { V d = nrm(C1 - B1); h = un(h, {smax(smax(cap(p, C1 - d * .6f, C1 + d * .4f, .33f, .34f), dot(p - C1, d) - .1f, .03f), -cap(p, C1, C1 + d * .5f, .25f, .27f), .03f), WHITE}); V w = C1 + d * .1f, pm = LO + v3(-.05f, -.2f, .02f); float g = cap(p, w - d * .5f, w + (pm - w) * .5f, .18f, .18f); g = smin(g, ell(p - pm, v3(.3f, .11f, .34f)), .15f); h = un(h, {g, SKIN}); }
  { V d = nrm(C2 - B2); h = un(h, {smax(smax(cap(p, C2 - d * .6f, C2 + d * .4f, .33f, .34f), dot(p - C2, d) - .1f, .03f), -cap(p, C2, C2 + d * .5f, .25f, .27f), .03f), WHITE}); V w = C2 + d * .12f, u0 = nrm(v3(-.06f, 1, .12f)), s0 = nrm(v3(1, .06f, .25f)), up = u0 * cosf(WAVE) + s0 * sinf(WAVE), sd = s0 * cosf(WAVE) - u0 * sinf(WAVE), nn = cross(sd, up), pc = w + up * .42f; V q = p - pc; V l = {dot(q, sd), dot(q, up), dot(q, nn)};
    float g = cap(p, w - d * .5f, w + up * .12f, .17f, .165f); g = smin(g, box(l, v3(.235f, .25f, .085f), .085f), .12f); g = smin(g, fingers(p, pc + up * .2f, up, sd, nn * .25f, .42f), .05f); g = smin(g, smin(cap(p, pc + sd * .14f - up * .14f, pc + sd * .36f + up * .06f, .08f, .07f), cap(p, pc + sd * .36f + up * .06f, pc + sd * .42f + up * .24f, .07f, .052f), .03f), .08f); if (HANDS != 1) h = un(h, {g, HAND}); }
  // 노트북 또는 책
  V q = loc(p); if (len(q - v3(0, .5f, -.2f)) > 1.9f) return un(h, {len(q - v3(0, .5f, -.2f)) - 1.6f, METAL});
  if (S == 0) { h = un(h, {box(q, v3(1.02f, .05f, .66f), .045f), METAL}); V s = rotX(q - v3(0, .04f, -.66f), .26f); s = s - v3(0, .7f, 0); H sc = {box(s, v3(1.02f, .7f, .04f), .038f), METAL}; if (s.z > .02f && fabsf(s.x) < .94f && fabsf(s.y) < .62f) sc.m = SCREEN; h = un(h, sc); }
  else { V s = rotX(q - v3(0, .02f, -.1f), .62f); s = s - v3(0, .62f, 0); float ax = fabsf(s.x); V u = rotY(v3(ax, s.y, s.z), .22f); float bend = .1f * expf(-ax * 7.f) - .05f * sstep(.0f, .9f, ax);
    h = un(h, {box(u - v3(.5f, 0, -.05f), v3(.53f, .79f, .03f), .02f), COVER}); H pg = {box(u - v3(.485f, 0, .03f + bend * .4f), v3(.485f, .74f, .055f), .02f) * .9f, PAGE}; h = un(h, pg); }
  return h;
}
static H scene(V p) {
  H h = {p.z + 3.4f, BACK}; if (EMPTY) return h;
  V q = rotY(p, -TURN); float b = box(q - v3(0, -1.6f, .2f), v3(3.f, 4.3f, 2.9f), .1f); if (b > .4f) return un(h, {b, ROBE});
  return un(h, king(q));
}
struct M { V a; float gloss, rough; V e; };
static M mat(int m, V p) {
  M r = {{.84f, .84f, .84f}, 0, 0, {0, 0, 0}};
  switch (m) {
  case HAND: case SKIN: r.a = {.86f, .8f, .74f}; break;
  case HAIR: r.a = {.02f, .02f, .024f}; break;
  case ROBE: r.a = {.7f, .022f, .012f}; r.gloss = 1; r.rough = .22f; break;
  case GOLD: r.a = {.95f, .6f, .02f}; r.gloss = 1; r.rough = .2f; break;
  case WHITE: r.a = {.86f, .865f, .875f}; break;
  case HAT: r.a = {.014f, .014f, .017f}; r.gloss = 1; r.rough = .16f; break;
  case DARK: r.a = {.014f, .014f, .017f}; r.gloss = 1; r.rough = .1f; break;
  case METAL: r.a = {.78f, .79f, .81f}; r.gloss = 1; r.rough = .1f; break;
  case BLUE: r.a = {.004f, .098f, .66f}; r.gloss = 1; r.rough = .12f; break;
  case COVER: r.a = {.004f, .06f, .4f}; r.gloss = 1; r.rough = .2f; break;
  case SCREEN: { V q = loc(rotY(p, -TURN) - v3(0, .42f, 0)), s = rotX(q - v3(0, .04f, -.66f), .26f); s = s - v3(0, .7f, 0); float d = tex(0, s.x / 1.88f + .5f, .5f - s.y / 1.88f); bool on = d < 0; r.a = {.02f, .02f, .02f}; r.e = on ? v3(1.f, 1.f, 1.f) : v3(.004f, .1f, .66f); r.gloss = 1; r.rough = .03f; break; }
  case PAGE: { V q = loc(rotY(p, -TURN) - v3(0, .42f, 0)), s = rotX(q - v3(0, .02f, -.1f), .62f); s = s - v3(0, .62f, 0); float u = s.x / 1.9f + .5f, v = .5f - s.y / 1.9f; float k = tex(1, u, v) < 0 ? 1.f : 0.f; r.a = v3(.88f, .885f, .9f) * (1 - k) + v3(.015f, .015f, .02f) * k; break; }
  case BACK: r.a = BG; break;
  }
  return r;
}
// ---------- 빛과 카메라 ----------
static V LC = {-3.5f, 5.5f, 4}, LU, LW, LN; static float LE = 14, ENV = .5f, LS = 1.6f;
static float march(V o, V d, float tmax, int& m, int steps, float e0) { float t = e0 * 4; for (int i = 0; i < steps; i++) { H h = scene(o + d * t); if (h.d < e0 * (1 + t * .3f)) { m = h.m; return t; } t += h.d * .82f; if (t > tmax) break; } return -1; }
static V normal(V p) { const float e = .0012f; V k1 = {1, -1, -1}, k2 = {-1, -1, 1}, k3 = {-1, 1, -1}, k4 = {1, 1, 1}; return nrm(k1 * scene(p + k1 * e).d + k2 * scene(p + k2 * e).d + k3 * scene(p + k3 * e).d + k4 * scene(p + k4 * e).d); }
static V envc(V d) { float k = ENV * (.55f + .45f * d.y); return {k * .97f, k, k * 1.05f}; }
static bool FIRST = false;
#pragma omp threadprivate(FIRST)
static V path(V o, V d, R& r) {
  V L = {0, 0, 0}, T = {1, 1, 1}; bool spec = true;
  for (int b = 0; b < 5; b++) {
    int m = 0; float t = march(o, d, 24, m, b ? 90 : 190, b ? .0018f : .0008f); if (!b) FIRST = t > 0 && (HANDS == 2 ? m == HAND : m != BACK);
    if (spec && b) { float den = dot(d, LN); if (den < 0) { float tl = dot(LC - o, LN) / den; if (tl > 0 && (t < 0 || tl < t)) { V q = o + d * tl - LC; if (fabsf(dot(q, LU)) < LS && fabsf(dot(q, LW)) < LS) { L = L + T * fminf(LE, 4.f); break; } } } }
    if (t < 0) { L = L + T * envc(d); break; }
    V p = o + d * t, n = normal(p); if (dot(n, d) > 0) n = n * -1.f; M k = mat(m, p); if (spec || b == 0) L = L + T * k.e * (b ? .35f : 1.f);
    if (k.gloss > 0) { float c = clampf(-dot(n, d), 0, 1), F = .04f + .96f * powf(1 - c, 5); float pr = b ? F : fmaxf(F, .4f); if (r.f() < pr) { T = T * (F / pr); V u = {r.f() * 2 - 1, r.f() * 2 - 1, r.f() * 2 - 1}; d = nrm(d - n * (2 * dot(d, n)) + u * k.rough); if (dot(d, n) < 0) d = d - n * (2 * dot(d, n)); o = p + n * .004f; spec = true; continue; } T = T * ((1 - F) / (1 - pr)); }
    T = T * k.a;
    { V q = LC + LU * ((r.f() * 2 - 1) * LS) + LW * ((r.f() * 2 - 1) * LS), l = q - p; float D2 = dot(l, l), dl = sqrtf(D2); l = l * (1 / dl); float c = dot(n, l), cl = -dot(LN, l); if (c > 0 && cl > 0) { int mm; if (march(p + n * .004f, l, dl, mm, 80, .0018f) < 0) L = L + T * (LE * c * cl * 4 * LS * LS / (D2 * 3.14159f)); } }
    float a = 6.28318f * r.f(), z = r.f() * 2 - 1, s = sqrtf(1 - z * z); d = nrm(n * 1.0001f + v3(s * cosf(a), s * sinf(a), z)); o = p + n * .004f; spec = false;
    if (b > 1) { float q = fmaxf(T.x, fmaxf(T.y, T.z)); if (r.f() > q) break; T = T * (1 / q); }
  }
  return L;
}
static float tone(float x) { x = fmaxf(x, 0); x = x * (1 + x * .02f) / (1 + x * .24f) * 1.13f; x = clampf(x, 0, 1); return x <= .0031308f ? 12.92f * x : 1.055f * powf(x, 1 / 2.4f) - .055f; }
int main(int c, char** v) {
  S = atoi(v[1]); EMPTY = getenv("EMPTY"); if (getenv("HANDS")) HANDS = atoi(getenv("HANDS")); if (getenv("CALM")) getenv_calm = true; if (getenv("WAVE")) WAVE = atof(getenv("WAVE")); float cx0 = 0, cy0 = 0, cx1 = 1, cy1 = 1; if (getenv("CROP")) sscanf(getenv("CROP"), "%f,%f,%f,%f", &cx0, &cy0, &cx1, &cy1); int W = 0, H_ = 0; sscanf(v[2], "%dx%d", &W, &H_); int spp = atoi(v[3]); const float asp = float(W) / H_; if (c > 5) loadGlyph(v[5]);
  V ro = {0, 0, 8}, ta = {0, 0, 0}; const float shx = getenv("SHX") ? atof(getenv("SHX")) : 0; float fov = .3f, ap = .03f, fd = 0, ex = 1; V lt = {0, 0, 0};
  ro = {0, .2f, 13}; ta = {0, -1.05f, 0}; fov = getenv("FOV") ? atof(getenv("FOV")) : .262f; LC = {-5.2f, 5.6f, 6.6f}; LS = 1.7f; LE = 21; ENV = .5f; lt = {0, -1, 0}; ap = .02f; fd = 11.6f; if (getenv("TAY")) ta.y = atof(getenv("TAY")); if (getenv("TURN")) TURN = atof(getenv("TURN"));
  LN = nrm(lt - LC); LU = nrm(cross(LN, v3(0, 1, 0))); LW = cross(LU, LN); if (!fd) fd = len(ta - ro); V f = nrm(ta - ro), s = nrm(cross(f, v3(0, 1, 0))), u = cross(s, f);
  vector<unsigned char> out(W * H_ * 3); vector<V> im(W * H_), sm(W * H_); vector<float> al(W * H_, 1.f); const bool ALPHA = getenv("ALPHA"); if (ALPHA) BG = {.8f, .8f, .8f};
#pragma omp parallel for schedule(dynamic, 8)
  for (int y = 0; y < H_; y++) for (int x = 0; x < W; x++) { if (x < cx0 * W || x >= cx1 * W || y < cy0 * H_ || y >= cy1 * H_) { al[y * W + x] = 0; im[y * W + x] = {1, 1, 1}; continue; } R r{(unsigned long long)(y * W + x + 1) * 0x9E3779B97F4A7C15ull}; for (int i = 0; i < 4; i++) r.f(); V a = {0, 0, 0}; int hit = 0;
    for (int i = 0; i < spp; i++) { float px = (2 * (x + r.f()) / W - 1 - shx) * fov * asp, py = (1 - 2 * (y + r.f()) / H_) * fov; V d = nrm(f + s * px + u * py); V F = ro + d * (fd / dot(d, f)); float A = 6.28318f * r.f(), q = ap * sqrtf(r.f()); V o = ro + s * (q * cosf(A)) + u * (q * sinf(A)); V k = path(o, nrm(F - o), r); if (ALPHA) { if (!FIRST) continue; hit++; } a = a + v3(fminf(k.x, 6), fminf(k.y, 6), fminf(k.z, 6)); }
    if (ALPHA) { al[y * W + x] = float(hit) / spp; if (!hit) { im[y * W + x] = {1, 1, 1}; continue; } a = a * (float(spp) / hit); }
    im[y * W + x] = {tone(a.x * ex / spp), tone(a.y * ex / spp), tone(a.z * ex / spp)}; }
  // 비슷한 조각끼리 평균을 내 잡티를 줄인다
  const float hh = c > 6 ? atof(v[6]) : .05f; const int K = 6, Q = 2;
#pragma omp parallel for schedule(dynamic, 8)
  for (int y = 0; y < H_; y++) for (int x = 0; x < W; x++) { V a = {0, 0, 0}; float w = 0; for (int j = -K; j <= K; j++) for (int i = -K; i <= K; i++) { int X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H_) continue; float d = 0; int n = 0; for (int l = -Q; l <= Q; l++) for (int k = -Q; k <= Q; k++) { int ax = x + k, ay = y + l, bx = X + k, by = Y + l; if (min(min(ax, ay), min(bx, by)) < 0 || max(ax, bx) >= W || max(ay, by) >= H_) continue; V e = im[ay * W + ax] - im[by * W + bx]; d += dot(e, e); n++; } float q = expf(-d / (n * 3 * hh * hh)); a = a + im[Y * W + X] * q; w += q; } sm[y * W + x] = a * (1 / w); }
  for (int y = 0; y < H_; y++) for (int x = 0; x < W; x++) { R r{(unsigned long long)(y * W + x + 7) * 0x9E3779B97F4A7C15ull}; for (int i = 0; i < 4; i++) r.f(); V a = sm[y * W + x]; float g = 0; unsigned char* o = &out[(y * W + x) * 3]; float q[3] = {a.x, a.y, a.z}; for (int i = 0; i < 3; i++) o[i] = clampf(q[i] + g, 0, 1) * 255 + .5f; }
  if (FILE* Z = fopen((string(v[4]) + ".f32").c_str(), "wb")) { fwrite(sm.data(), sizeof(V), sm.size(), Z); fclose(Z); }
  if (ALPHA) { FILE* A = fopen((string(v[4]) + ".a32").c_str(), "wb"); fwrite(al.data(), 4, al.size(), A); fclose(A); }
  FILE* F = fopen(v[4], "wb"); fprintf(F, "P6 %d %d 255\n", W, H_); fwrite(out.data(), 1, out.size(), F); fclose(F);
}
