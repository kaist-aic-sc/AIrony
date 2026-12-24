// 거짓말하면 코가 길어지는 로봇을 그리는 경로 추적기. 외부 모델이나 사진은 쓰지 않는다.
//   render.sh 가 부른다: ./robot <0 시치미 떼는 얼굴, 1 멋쩍게 웃는 얼굴> <크기> <표본 수> 출력.ppm [글자.pgm] [잡티 줄이기 세기]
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


enum { SHELL, BODY, METAL, DARK, SCREEN, GLOVE, BADGE, NOSE, BACK };
struct H { float d; int m; };
static int S = 0; static V BG = {.96f, .635f, .004f}; static bool EMPTY = false; static int PART = 0; /* 0 코 없이, 1 코만, 2 모두 */ static float NL = 4.4f, NT = .215f /* 코의 길이와 코끝의 반지름 */, WAVE = 0; static bool MIR = false;
static inline H un(H a, H b) { return a.d < b.d ? a : b; }
// 모서리가 둥근 네모 판(가로 hw, 세로 hh, 두께 t, 모퉁이 r, 가장자리 e)
static float plate(V p, float hw, float hh, float r, float t, float e) { float x = fabsf(p.x) - hw + r, y = fabsf(p.y) - hh + r, d = hypotf(fmaxf(x, 0), fmaxf(y, 0)) + fminf(fmaxf(x, y), 0) - r + e, z = fabsf(p.z) - t + e; return fminf(fmaxf(d, z), 0) + hypotf(fmaxf(d, 0), fmaxf(z, 0)) - e; }
static float cyl(V p, float r, float h, float e) { float d = hypotf(p.x, p.y) - r + e, z = fabsf(p.z) - h + e; return fminf(fmaxf(d, z), 0) + hypotf(fmaxf(d, 0), fmaxf(z, 0)) - e; } // z 방향 원기둥
static float ring(V p, float R0, float r) { return hypotf(hypotf(p.x, p.y) - R0, p.z) - r; }
// ---------- 머리 ----------
static V HC = {-.3f, .3f, .1f}; static float YAW = .78f, PIT = -.1f; // 오른쪽으로 돌리고 조금 든다
static V hl(V p) { return rotX(rotY(p - HC, -YAW), -PIT); }
static const float FZ = 1.02f, NY = -.13f; // 얼굴 면, 코의 높이
static H headh(V q) {
  float s = box(q, v3(1.42f, 1.17f, 1.f), .5f); H h = {s, SHELL};
  float fr = plate(q - v3(0, 0, .93f), 1.18f, .94f, .42f, .13f, .06f); h = un(h, {fr, METAL});          // 화면 테
  float sc = plate(q - v3(0, 0, .97f), 1.09f, .85f, .35f, .13f, .05f); h = un(h, {sc, SCREEN});         // 화면
  { V e = {fabsf(q.x) - 1.46f, q.y, q.z}; float c = cyl(v3(e.y, e.z, e.x), .4f, .17f, .07f); h = un(h, {c, METAL}); c = cyl(v3(e.y, e.z, e.x - .14f), .24f, .12f, .06f); h = un(h, {c, BODY}); } // 귀
  { float b = cyl(v3(q.x, q.z, q.y - 1.18f), .3f, .1f, .05f); h = un(h, {b, METAL}); h = un(h, {cap(q, v3(0, 1.15f, 0), v3(0, 1.72f, 0), .055f, .045f), DARK}); h = un(h, {sph(q - v3(0, 1.86f, 0), .23f), BODY}); } // 안테나
  { V n = q - v3(0, NY, FZ + .1f); float c = smax(cyl(n, .32f, .14f, .06f), -cyl(n - v3(0, 0, .2f), .23f, .3f, .02f), .04f); h = un(h, {c, METAL}); } // 코가 드나드는 구멍 테
  return h;
}
static float nose(V q) { V a = v3(0, NY, FZ - .3f), b = v3(0, NY, FZ + NL); return cap(q, a, b, .2f, NT); }
// ---------- 몸 ----------
static const V A2 = {-1.42f, -1.95f, -.1f}, B2 = {-2.1f, -2.95f, .5f}, C2 = {-1.98f, -1.98f, 1.4f}; // 맹세하는 팔
static const V A1 = {1.02f, -1.95f, -.1f}, B1 = {1.86f, -3.05f, .15f}, C1 = {1.2f, -3.95f, .8f};        // 허리에 얹은 팔
static float fingers(V p, V base, V up, V side, V bend, float L) { float d = 1e9f; static const float l[4] = {.86f, 1, .95f, .78f}; for (int i = 0; i < 4; i++) { V a = base + side * ((i - 1.5f) * .155f), m = a + up * (L * .55f * l[i]), e = m + nrm(up + bend) * (L * .5f * l[i]); d = fminf(d, smin(cap(p, a, m, .086f, .08f), cap(p, m, e, .08f, .07f), .02f)); } return d; }
static H body(V p) {
  V q = rotY(p - v3(-.2f, -3.1f, -.25f), -.3f);
  float b = box(q, v3(1.2f, 1.62f, .92f), .55f); b = smax(b, q.y * .97f + fabsf(q.x) * .24f - 1.62f, .25f); H h = {b, BODY};
  h = un(h, {plate(q - v3(0, .3f, .9f), .62f, .62f, .2f, .09f, .05f), BADGE});
  if (q.y > -1.2f) h.d = fminf(h.d, q.y + 1.6f); // 다리는 아래쪽에서만 정확히 잰다
  else { // 허리와 다리: 컴퓨터 화면에서만 보인다
    h = un(h, {cyl(v3(q.x, q.z, q.y + 1.7f), .74f, .16f, .07f), DARK}); h = un(h, {box(q + v3(0, 2.2f, 0), v3(.95f, .38f, .7f), .3f), BODY});
    for (int k = -1; k <= 1; k += 2) { h = un(h, {sph(q - v3(k * .56f, -2.74f, .02f), .42f), METAL}); h = un(h, {cap(q, v3(k * .57f, -2.9f, .02f), v3(k * .6f, -4.1f, .06f), .31f, .31f), BODY}); h = un(h, {sph(q - v3(k * .6f, -4.3f, .1f), .38f), METAL}); h = un(h, {cap(q, v3(k * .6f, -4.75f, .06f), v3(k * .62f, -8.5f, .02f), .41f, .5f), SHELL}); }
  }
  { V n = p - v3(-.24f, -1.1f, -.02f); for (int i = 0; i < 6; i++) { V r = v3(n.x, n.z, n.y + .5f - i * .17f); h = un(h, {ring(r, .4f, .1f), DARK}); } } // 목
  auto arm = [&](V a, V m, V c) { h = un(h, {sph(p - a, .46f), METAL}); h = un(h, {cap(p, a, m, .27f, .27f), BODY}); h = un(h, {sph(p - m, .33f), METAL}); h = un(h, {cap(p, m, c, .27f, .3f), BODY}); };
  arm(A2, B2, C2); arm(A1, B1, C1);
  { // 허리에 얹은 주먹
    V d = nrm(C1 - B1), n0 = v3(.25f, .15f, 1), nn = nrm(n0 - d * dot(n0, d)), sd = cross(d, nn), w = C1 + d * .12f, pc = w + d * .46f; V l = {dot(p - pc, sd), dot(p - pc, d), dot(p - pc, nn)};
    h = un(h, {ring(v3(dot(p - w, sd), dot(p - w, nn), dot(p - w, d)), .27f, .1f), METAL});
    float g = cap(p, w - d * .1f, w + d * .16f, .24f, .24f); g = smin(g, box(l, v3(.34f, .3f, .2f), .16f), .14f);
    for (int i = 0; i < 4; i++) { V k = pc + sd * ((i - 1.5f) * .17f) + d * .24f + nn * .08f; g = smin(g, cap(p, k, k - nn * .34f + d * .05f, .1f, .09f), .05f); }
    g = smin(g, cap(p, pc - sd * .26f - d * .1f + nn * .06f, pc - sd * .36f + d * .22f + nn * .12f, .1f, .085f), .06f); h = un(h, {g, GLOVE});
  }
  { V d = nrm(C2 - B2), w = C2 + d * .1f, u0 = nrm(v3(-.05f, 1, .1f)), s0 = nrm(v3(1, .05f, .3f)), up = u0 * cosf(WAVE) + s0 * sinf(WAVE), sd = s0 * cosf(WAVE) - u0 * sinf(WAVE), nn = cross(sd, up), pc = w + up * .5f; V l = {dot(p - pc, sd), dot(p - pc, up), dot(p - pc, nn)};
    h = un(h, {ring(v3(dot(p - w, sd), dot(p - w, nn), dot(p - w, up)), .27f, .1f), METAL});
    float g = cap(p, w - d * .1f, w + up * .16f, .24f, .24f); g = smin(g, box(l, v3(.32f, .32f, .13f), .125f), .14f); g = smin(g, fingers(p, pc + up * .26f, up, sd, nn * .2f, .52f), .05f); g = smin(g, smin(cap(p, pc + sd * .2f - up * .18f, pc + sd * .48f + up * .06f, .11f, .095f), cap(p, pc + sd * .48f + up * .06f, pc + sd * .55f + up * .3f, .095f, .075f), .03f), .1f); h = un(h, {g, GLOVE}); }
  return h;
}
static H robot(V p) {
  H h = {1e9f, 0}; V q = hl(p); float f = len(q - v3(0, .3f, 0));
  if (PART != 1) { h = f > 3.2f ? H{f - 2.6f, SHELL} : headh(q); H b = body(p); h = un(h, b); }
  if (PART) h = un(h, {nose(q), NOSE});
  return h;
}
static H scene(V p) { H h = {p.z + 3.4f, BACK}; if (EMPTY) return h; return un(h, robot(p)); }
struct M { V a; float gloss, rough; V e; };
static float tex(int k, float u, float v) { if (u < 0 || v < 0 || u > 1 || v > 1) return 1; return glyph((u + (k & 1)) * .5f, (v + (k >> 1)) * .5f); }
static float seg(float x, float y, float ax, float ay, float bx, float by, float r) { float px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, h = clampf((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1); return hypotf(px - dx * h, py - dy * h) - r; }
static float arc(float x, float y, float cx, float cy, float R0, float a0, float a1, float r) { float a = atan2f(y - cy, x - cx); if (a < a0 - 1.f) a += 6.28318f; a = clampf(a, a0, a1); return hypotf(x - cx - R0 * cosf(a), y - cy - R0 * sinf(a)) - r; }
// 화면에 뜬 얼굴: 0 검정, 1 흰빛, 2 분홍빛, 3 하늘빛
static int faceat(float x, float y) {
  if (S == 0) { // 시치미: 얼굴은 딴 데를 보고 눈동자만 이쪽을 본다
    auto eye = [&](float ex, float ey, float rx, float ry, float lid, float slope, float px, float py, float pr) { if ((ex * ex) / (rx * rx) + (ey * ey) / (ry * ry) >= 1 || ey > lid + slope * ex) return -1; if (hypotf(ex - px, ey - py) < pr) return hypotf(ex - px - .05f, ey - py - .06f) < .045f ? 1 : 0; return 1; };
    for (int k = -1; k <= 1; k += 2) { int a = eye(x - k * .56f, y - .27f, .29f, .31f, 1, 0, -.1f, .1f, .15f); if (a >= 0) return a; if (arc(x, y, k * .56f, .32f, .38f, 1.05f, 2.1f, .042f) < 0) return 1; }
    float m = hypotf(x + .02f, y + .635f); if (m < .12f && m > .05f) return 1; // 휘파람
    return 0;
  }
  if (S == 2) { // 들켰다: 눈을 피하고, 볼이 붉어지고, 입이 떨리고, 식은땀이 난다
    { float px = x - .9f, py = y - .4f, q = clampf(py / .27f, 0, 1); if (hypotf(px, py - q * .27f) < mixf(.115f, .012f, q)) return hypotf(px + .035f, py + .01f) < .03f ? 1 : 3; }
    for (int k = -1; k <= 1; k += 2) { float bx = x - k * .78f, by = y + .16f, ex = x - k * .52f, ey = y - .24f; if ((bx * bx) / (.2f * .2f) + (by * by) / (.115f * .115f) < 1) return 2;
      if (seg(x, y, k * .34f, .72f, k * .74f, .6f, .042f) < 0) return 1; if ((ex * ex) / (.25f * .25f) + (ey * ey) / (.27f * .27f) < 1) return hypotf(ex + .13f, ey + .05f) < .11f ? 0 : 1; }
    float d = 9; for (int i = -6; i <= 6; i++) { float v = clampf(clampf(x, -.3f, .3f) + i * .02f, -.3f, .3f); d = fminf(d, hypotf(x - v, y + .65f - .05f * sinf(v * 15.70795f))); }
    return d < .05f ? 1 : 0;
  }
  for (int k = -1; k <= 1; k += 2) { if (arc(x, y, k * .56f, .2f, .25f, .15f, 2.99f, .064f) < 0) return 1; float bx = x - k * .78f, by = y + .1f; if ((bx * bx) / (.18f * .18f) + (by * by) / (.105f * .105f) < 1) return 2; }
  if (arc(x, y, 0, -.24f, .42f, -2.45f, -.69f, .05f) < 0) return 1;
  return 0;
}
static M mat(int m, V p) {
  M r = {{.84f, .84f, .84f}, 0, 0, {0, 0, 0}};
  switch (m) {
  case SHELL: r.a = {.86f, .865f, .875f}; r.gloss = 1; r.rough = .12f; break;
  case BODY: r.a = {.012f, .1f, .62f}; r.gloss = 1; r.rough = .16f; break; // 사이트의 파란색. 빨간 것은 코뿐이다
  case NOSE: r.a = {.7f, .022f, .012f}; r.gloss = 1; r.rough = .1f; break;
  case METAL: r.a = {.5f, .51f, .53f}; r.gloss = 1; r.rough = .12f; break;
  case DARK: r.a = {.014f, .014f, .017f}; r.gloss = 1; r.rough = .14f; break;
  case GLOVE: r.a = {.88f, .885f, .895f}; break;
  case BADGE: { V q = rotY(p - v3(-.2f, -3.1f, -.25f), -.3f); float d = tex(0, q.x / 1.24f + .5f, .5f - (q.y - .3f) / 1.24f); if (MIR) d = tex(0, .5f - q.x / 1.24f, .5f - (q.y - .3f) / 1.24f); r.a = d < 0 ? v3(.015f, .015f, .02f) : v3(.88f, .885f, .895f); break; }
  case SCREEN: { V q = hl(p); int k = q.z > 1.f ? faceat(q.x, q.y) : 0; r.a = {.016f, .016f, .02f}; r.e = k == 1 ? v3(1, 1, 1) : k == 2 ? v3(.95f, .16f, .22f) : k == 3 ? v3(.06f, .5f, 1.f) : v3(0, 0, 0); r.gloss = 1; r.rough = .03f; break; }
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
    int m = 0; float t = march(o, d, 24, m, b ? 90 : 190, b ? .0018f : .0008f); if (!b) FIRST = t > 0 && (PART == 3 ? m == NOSE : m != BACK);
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
  S = atoi(v[1]); EMPTY = getenv("EMPTY"); if (getenv("PART")) PART = atoi(getenv("PART")); MIR = getenv("MIRROR"); if (getenv("NL")) NL = atof(getenv("NL")); if (getenv("NT")) NT = atof(getenv("NT")); if (getenv("YAW")) YAW = atof(getenv("YAW")); if (getenv("PIT")) PIT = atof(getenv("PIT")); if (getenv("WAVE")) WAVE = atof(getenv("WAVE")); float cx0 = 0, cy0 = 0, cx1 = 1, cy1 = 1; if (getenv("CROP")) sscanf(getenv("CROP"), "%f,%f,%f,%f", &cx0, &cy0, &cx1, &cy1); int W = 0, H_ = 0; sscanf(v[2], "%dx%d", &W, &H_); int spp = atoi(v[3]); const float asp = float(W) / H_; if (c > 5) loadGlyph(v[5]);
  V ro = {0, 0, 8}, ta = {0, 0, 0}; const float shx = getenv("SHX") ? atof(getenv("SHX")) : 0, shy = getenv("SHY") ? atof(getenv("SHY")) : 0; float fov = .3f, ap = .03f, fd = 0, ex = 1; V lt = {0, 0, 0};
  ro = {0, .2f, 13}; ta = {0, -1.05f, 0}; fov = getenv("FOV") ? atof(getenv("FOV")) : .262f; LC = {-5.2f, 5.6f, 6.6f}; LS = 1.7f; LE = 21; ENV = .5f; lt = {0, -1, 0}; ap = .02f; fd = 11.6f; if (getenv("TAY")) ta.y = atof(getenv("TAY")); if (getenv("AP")) ap = atof(getenv("AP"));
  LN = nrm(lt - LC); LU = nrm(cross(LN, v3(0, 1, 0))); LW = cross(LU, LN); if (!fd) fd = len(ta - ro); V f = nrm(ta - ro), s = nrm(cross(f, v3(0, 1, 0))), u = cross(s, f);
  vector<unsigned char> out(W * H_ * 3); vector<V> im(W * H_), sm(W * H_); vector<float> al(W * H_, 1.f); const bool ALPHA = getenv("ALPHA"); if (ALPHA) BG = {.8f, .8f, .8f};
#pragma omp parallel for schedule(dynamic, 8)
  for (int y = 0; y < H_; y++) for (int x = 0; x < W; x++) { if (x < cx0 * W || x >= cx1 * W || y < cy0 * H_ || y >= cy1 * H_) { al[y * W + x] = 0; im[y * W + x] = {1, 1, 1}; continue; } R r{(unsigned long long)(y * W + x + 1) * 0x9E3779B97F4A7C15ull}; for (int i = 0; i < 4; i++) r.f(); V a = {0, 0, 0}; int hit = 0;
    for (int i = 0; i < spp; i++) { float px = (2 * (x + r.f()) / W - 1 - shx) * fov * asp * (MIR ? -1 : 1), py = (1 - 2 * (y + r.f()) / H_) * fov + shy; V d = nrm(f + s * px + u * py); V F = ro + d * (fd / dot(d, f)); float A = 6.28318f * r.f(), q = ap * sqrtf(r.f()); V o = ro + s * (q * cosf(A)) + u * (q * sinf(A)); V k = path(o, nrm(F - o), r); if (ALPHA) { if (!FIRST) continue; hit++; } a = a + v3(fminf(k.x, 6), fminf(k.y, 6), fminf(k.z, 6)); }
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
