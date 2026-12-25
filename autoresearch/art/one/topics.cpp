// 주제 구역의 그림을 그리는 경로 추적기. 외부 모델이나 사진은 쓰지 않는다.
//   render.sh 가 부른다: ./topics <장면> <크기> <표본 수> 출력.ppm [글자.pgm] [잡티 줄이기 세기]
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

enum { PLASTER, BACK, BLUE, BLACK, PAPER, WHITEG, LAMP, WOOD, ROAD, PALE, LENS, SEEN };
struct H { float d; int m; };
static int S = 0; static V BG = {.8f, .82f, .86f}, AC = {.9f, .06f, .02f}, FR = {.012f, .012f, .014f};
static V hexc(const char* k, V d) { const char* s = getenv(k); if (!s) return d; unsigned h; sscanf(s, "%x", &h); auto f = [](float s) { s /= 255; return s <= .04045f ? s / 12.92f : powf((s + .055f) / 1.055f, 2.4f); }; return {f(h >> 16), f((h >> 8) & 255), f(h & 255)}; }
static inline H un(H a, H b) { return a.d < b.d ? a : b; }
static float sweep(V p, float wall) { return smin(p.y, p.z + wall, 1.6f); }

// 연필: a 가 심 끝, dir 가 몸통 방향
static H pencil(V p, V a, V dir, float L) { V q = p - a; float t = dot(q, dir); V r = q - dir * t; V u = nrm(cross(dir, fabsf(dir.y) > .9f ? v3(1, 0, 0) : v3(0, 1, 0))), w = cross(dir, u); float x = fabsf(dot(r, u)), y = fabsf(dot(r, w)); float hx = fmaxf(x * .866f + y * .5f, y), R0 = .105f, rl = len(r); float body = fmaxf(hx - R0, fmaxf(.42f - t - (hx > .09f ? .05f * cosf(6 * atan2f(y, x)) : 0), t - L)); float cone = fmaxf((rl - .012f - t * .27f) * .95f, fmaxf(-t, t - .52f)); cone = fmaxf(cone, hx - R0); H h = {body - .004f, BLUE}; h = un(h, {cone, t < .15f ? BLACK : WOOD}); h = un(h, {fmaxf(rl - .126f, fmaxf(L - .02f - t, t - L - .2f)), WHITEG}); return un(h, {fmaxf(rl - .1f, fmaxf(L - t, t - L - .4f)) - .012f, PALE}); }
static V P[3], D[3]; static bool see = false; // see: 휴대폰 화면 너머
#pragma omp threadprivate(see)
static V PC = {0, 0, 0}, PX, PY, PZ; static const float PW = .56f, PH = 1.12f;
static float rr(float x, float y, float hx, float hy, float R) { float qx = fabsf(x) - hx + R, qy = fabsf(y) - hy + R; return hypotf(fmaxf(qx, 0), fmaxf(qy, 0)) + fminf(fmaxf(qx, qy), 0) - R; }

static V page(V p, int i) { return rotY(p - v3(-1.f + i * 1.f, .03f + i * .05f, -.75f + i * .6f), .2f - i * .2f); }
static bool EMPTY = false;
static H scene(V p) {
  H h = {1e9f, 0};
  if (EMPTY) return {S == 4 || S == 8 ? p.z + 3.5f : S == 10 ? sweep(p, 3.4f) : p.y, BACK};
  switch (S) {
  case 0: { h = {sweep(p - v3(0, -1.9f, 0), 3.f), BACK}; V q = rotY(p, -.5f);
    float b = box(q, v3(.52f, 1.3f, .32f), .14f); for (int i = -1; i < 2; i++) b = fmaxf(b, -(sph(q - v3(0, i * .8f, .42f), .3f))); h = un(h, {b, BLACK});
    for (int i = -1; i < 2; i++) { V c = q - v3(0, i * .8f, .22f); h = un(h, {ell(c, v3(.3f, .3f, .13f)), i == -1 ? LAMP : LENS}); float t = fabsf(hypotf(c.x, c.y) - .35f) - .022f; t = fmaxf(t, fmaxf(-c.z - .05f, c.z - .5f + .3f * (.35f - c.y))); t = fmaxf(t, -c.y - .12f); h = un(h, {t - .006f, BLACK}); }
    h = un(h, {cap(q, v3(0, -1.2f, 0), v3(0, -4, 0), .11f, .11f), WHITEG}); h = un(h, {box(q - v3(0, 1.36f, 0), v3(.2f, .09f, .14f), .04f), WHITEG}); return h; }
  case 1: case 7: { h = {p.y, BACK}; float g = glyph(p.x / 4.f + .5f, p.z / 4.f + .5f) * 4.f, w = fabsf(p.y - .31f) - .31f; g += .05f; w += .05f; float d = fminf(fmaxf(g, w), 0) + hypotf(fmaxf(g, 0), fmaxf(w, 0)) - .05f; return un(h, {d, BLUE}); }
  case 2: { h = {p.z + 3.5f, BACK}; V q = rotX(rotY(p, -.62f), .04f); if (len(q) > 3.4f) return un(h, {len(q) - 3.f, PLASTER}); float d = smin(face(q), neck(q), .22f); return un(h, {smin(d, ears(q), .05f), PLASTER}); }
  case 4: case 8: { h = {p.z + 3.5f, BACK}; float a = -.75f; V q = rotX(rotY(p, a), .04f); if (len(q) > 3.9f) h = un(h, {len(q) - 3.5f, BLUE}); else { float e = smin(egg(q), neck(q), .22f); h = un(h, {e, see ? SEEN : BLUE});
      if (!see) { V m = rotZ(q - v3(0, 0, .62f), .05f); float f = face(m), sh = fabsf(f + .03f) - .03f; sh = smax(sh, -(m.z - .12f - .12f * m.y * m.y), .04f); sh = smax(sh, m.y - .74f, .06f); h = un(h, {sh, PLASTER}); } }
    if (S == 8 && !see) { V r = p - PC; V l = {dot(r, PX), dot(r, PY), dot(r, PZ)}; float o = rr(l.x, l.y, PW, PH, .2f), hole = rr(l.x, l.y, PW - .07f, PH - .07f, .14f); h = un(h, {fmaxf(smax(o, fabsf(l.z) - .06f, .03f), -hole), BLACK}); }
    return h; }
  case 3: case 6: { h = {p.y, BACK}; h = un(h, {box(p - v3(0, .02f, .35f), v3(1.95f, .02f, 2.85f), .01f), PAPER}); if (S == 3) for (int i = 0; i < 3; i++) h = un(h, pencil(p, P[i], D[i], 2.5f)); else h = un(h, pencil(p, P[0], D[0], 2.5f)); return h; }
  case 5: { h = {p.y, ROAD}; V q = p - v3(.35f, 0, -.2f); q = rotY(q, .0f);
    float b = box(q - v3(0, .92f, 0), v3(1.45f, .72f, .62f), .16f); H bus = {b, PLASTER}; if (q.y > .95f && q.y < 1.42f && fabsf(q.x) < 1.36f) { float c = fabsf(fmodf(q.x + 10.2f, .56f) - .28f); if (c < .25f) bus.m = BLACK; } if (fabsf(q.x) > 1.4f && q.y > .85f && q.y < 1.45f && fabsf(q.z) < .5f) bus.m = BLACK; if (q.y < .8f && q.y > .42f) bus.m = BLUE; h = un(h, bus);
    for (int i = 0; i < 2; i++) { V w = q - v3(i ? .85f : -.85f, .25f, 0); float r = hypotf(w.x, w.y); h = un(h, {fmaxf(r - .25f, fabsf(w.z) - .66f) - .02f, r < .12f ? PLASTER : BLACK}); } return h; }
  case 9: { h = {p.y, BACK}; for (int i = 0; i < 3; i++) { V q = page(p, i); h = un(h, {box(q, v3(1.35f, .012f, 1.75f), .006f), PAPER}); } h = un(h, pencil(p, P[0], D[0], 2.5f)); { V q = rotY(p - v3(-1.75f, .2f, 1.75f), .5f); H e = {box(q, v3(.42f, .19f, .24f), .07f), PLASTER}; if (q.x > -.1f) e.m = BLUE; h = un(h, e); } return h; }
  case 10: { h = {sweep(p, 3.4f), BACK}; float g = glyph(p.x / 3.2f + .5f, .5f - (p.y - 1.2f) / 3.2f) * 3.2f, w = fabsf(p.z + .5f) - .3f; g += .05f; w += .05f; h = un(h, {fminf(fmaxf(g, w), 0) + hypotf(fmaxf(g, 0), fmaxf(w, 0)) - .05f, PLASTER}); static const V c[4] = {{-1.42f, .36f, 1.5f}, {-.62f, .36f, 1.5f}, {.62f, .36f, 1.5f}, {1.42f, .36f, 1.5f}}; for (auto& k : c) h = un(h, {sph(p - k, .36f), BLUE}); return h; }
  }
  return h;
}

// ---------- 종이와 길의 무늬 ----------
static float inkAt(V p) {
  if (S == 3) return glyph(p.x / 3.9f + .5f, p.z / 3.9f + .5f) * 3.9f;
  if (S == 6) return glyph(p.x / 3.9f + .5f, p.z / 3.9f + .5f) * 3.9f;
  if (S == 9) for (int i = 2; i >= 0; i--) { V q = page(p, i); if (fabsf(q.x) > 1.35f || fabsf(q.z) > 1.75f || p.y < .03f + i * .05f) continue; float u = q.x / 3.5f + .5f, v = q.z / 3.5f + .5f; return glyph((u + (i & 1)) * .5f, (v + (i >> 1)) * .5f) * 7.f; }
  return 1e9f;
}

struct M { V a; float gloss, rough; V e; };
static M mat(int m, V p) {
  M r = {{.84f, .84f, .84f}, 0, 0, {0, 0, 0}};
  switch (m) {
  case PLASTER: r.a = {.86f, .865f, .875f}; break;
  case BACK: r.a = BG; break;
  case SEEN: r.a = {1.f, .342f, .552f}; break;
  case BLUE: r.a = AC; r.gloss = 1; r.rough = .3f; break;
  case BLACK: r.a = {.012f, .012f, .014f}; r.gloss = 1; r.rough = .1f; break;
  case WHITEG: r.a = {.8f, .81f, .83f}; r.gloss = 1; r.rough = .1f; break;
  case PALE: r.a = {.82f, .84f, .88f}; break;
  case WOOD: r.a = {.86f, .78f, .68f}; break;
  case LENS: r.a = {.02f, .022f, .03f}; r.gloss = 1; r.rough = .03f; break;
  case LAMP: r.a = {.02f, .1f, .5f}; r.gloss = 1; r.rough = .05f; { float k = 1; r.e = {.12f * k, .95f * k, 4.6f * k}; } break;
  case PAPER: { r.a = {.88f, .885f, .9f}; float d = inkAt(p); float k = sstep(S == 9 ? .02f : .012f, -.006f, d); r.a = r.a * (1 - k) + v3(.015f, .015f, .02f) * k; break; }
  case ROAD: { float n = hsh(floorf(p.x * 90) + floorf(p.z * 90) * 57); V q = p; float s = fmodf(q.x + 50.f, 1.5f); bool on = s < .8f && p.z > .9f && p.z < 6; r.a = on ? v3(.8f, .81f, .83f) : v3(.03f, .031f, .036f) * (.8f + .6f * n); break; }
  }
  return r;
}

// ---------- 빛과 카메라 ----------
static V LC = {-3.5f, 5.5f, 4}, LU, LW, LN; static float LE = 14, ENV = .5f, LS = 1.6f;
static float march(V o, V d, float tmax, int& m, int steps, float e0) { float t = e0 * 4; for (int i = 0; i < steps; i++) { H h = scene(o + d * t); if (h.d < e0 * (1 + t * .3f)) { m = h.m; return t; } t += h.d * .82f; if (t > tmax) break; } return -1; }
static V normal(V p) { const float e = .0012f; V k1 = {1, -1, -1}, k2 = {-1, -1, 1}, k3 = {-1, 1, -1}, k4 = {1, 1, 1}; return nrm(k1 * scene(p + k1 * e).d + k2 * scene(p + k2 * e).d + k3 * scene(p + k3 * e).d + k4 * scene(p + k4 * e).d); }
static V envc(V d) { float k = ENV * (.55f + .45f * d.y); return {k * .97f, k, k * 1.05f}; }
static V path(V o, V d, R& r) {
  V L = {0, 0, 0}, T = {1, 1, 1}; bool spec = true; see = false;
  for (int b = 0; b < 5; b++) {
    if (S == 8 && b == 0 && !EMPTY) { float t = dot(PC - o, PZ) / dot(d, PZ); V q = o + d * t - PC; float x = dot(q, PX), y = dot(q, PY); if (t > 0 && rr(x, y, PW - .07f, PH - .07f, .14f) < 0) { // 카메라 화면: 셔터와 얼굴을 잡은 네모
        float s = hypotf(x, y + PH - .29f), fx = x, fy = y - .06f; if (s < .1f || fabsf(s - .142f) < .014f) return {.86f, .86f, .86f}; if (fabsf(rr(fx, fy, .38f, .5f, .09f)) < .0125f && fabsf(fx) > .22f && fabsf(fy) > .34f) return {.86f, .86f, .86f}; if (rr(x, y - PH + .145f, .11f, .032f, .032f) < 0) return {.004f, .004f, .005f}; see = true, T = {.86f, .95f, 1.1f}; } }
    int m = 0; float t = march(o, d, 24, m, b ? 90 : 190, b ? .0018f : .0008f);
    if (spec && b) { float den = dot(d, LN); if (den < 0) { float tl = dot(LC - o, LN) / den; if (tl > 0 && (t < 0 || tl < t)) { V q = o + d * tl - LC; if (fabsf(dot(q, LU)) < LS && fabsf(dot(q, LW)) < LS) { L = L + T * fminf(LE, 3.f); break; } } } }
    if (t < 0) { L = L + T * envc(d); break; }
    V p = o + d * t, n = normal(p); if (dot(n, d) > 0) n = n * -1.f; M k = mat(m, p); if (spec || b == 0) L = L + T * k.e * (b ? .35f : 1.f);
    if (k.gloss > 0) { float c = clampf(-dot(n, d), 0, 1), F = .04f + .96f * powf(1 - c, 5); float pr = b ? F : fmaxf(F, .1f); if (r.f() < pr) { T = T * (F / pr); V u = {r.f() * 2 - 1, r.f() * 2 - 1, r.f() * 2 - 1}; d = nrm(d - n * (2 * dot(d, n)) + u * k.rough); if (dot(d, n) < 0) d = d - n * (2 * dot(d, n)); o = p + n * .004f; spec = true; continue; } T = T * ((1 - F) / (1 - pr)); }
    T = T * k.a;
    { V q = LC + LU * ((r.f() * 2 - 1) * LS) + LW * ((r.f() * 2 - 1) * LS), l = q - p; float D2 = dot(l, l), dl = sqrtf(D2); l = l * (1 / dl); float c = dot(n, l), cl = -dot(LN, l); if (c > 0 && cl > 0) { int mm; if (march(p + n * .004f, l, dl, mm, 80, .0018f) < 0) L = L + T * (LE * c * cl * 4 * LS * LS / (D2 * 3.14159f)); } }
    float a = 6.28318f * r.f(), z = r.f() * 2 - 1, s = sqrtf(1 - z * z); d = nrm(n * 1.0001f + v3(s * cosf(a), s * sinf(a), z)); o = p + n * .004f; spec = false;
    if (b > 1) { float q = fmaxf(T.x, fmaxf(T.y, T.z)); if (r.f() > q) break; T = T * (1 / q); }
  }
  return L;
}
static float tone(float x) { x = fmaxf(x, 0); x = x * (1 + x * .02f) / (1 + x * .24f) * 1.13f; x = clampf(x, 0, 1); return x <= .0031308f ? 12.92f * x : 1.055f * powf(x, 1 / 2.4f) - .055f; }
int main(int c, char** v) {
  S = atoi(v[1]); EMPTY = getenv("EMPTY"); int W = 0, H_ = 0; sscanf(v[2], "%dx%d", &W, &H_); int spp = atoi(v[3]); const float asp = float(W) / H_; if (c > 5) loadGlyph(v[5]);
  V ro = {0, 0, 8}, ta = {0, 0, 0}; const float shx = getenv("SHX") ? atof(getenv("SHX")) : 0, shy = getenv("SHY") ? atof(getenv("SHY")) : 0; float fov = .3f, ap = .03f, fd = 0, ex = 1; V lt = {0, 0, 0};
  const V blue = {.004f, .108f, .72f}, light = {.72f, .75f, .8f}, dark = {.012f, .013f, .016f}, yellow = {.96f, .635f, .004f};
  switch (S) {
  case 0: BG = light; ro = {.6f, .3f, 9}; ta = {.02f, -.12f, 0}; fov = .185f; LC = {-4.5f, 5, 5.5f}; break;
  case 1: BG = yellow; ro = {0, 7.6f, 4.4f}; ta = {0, .1f, -.12f}; fov = .272f; LC = {-5.2f, 4.2f, -2.4f}; LS = 1.1f; LE = 26; break;
  case 7: BG = light; ro = {0, 7.6f, 4.4f}; ta = {0, .1f, .1f}; fov = .245f; LC = {-5.2f, 4.2f, -2.4f}; LS = 1.1f; LE = 24; break;
  case 2: BG = dark; ro = {0, .1f, 9}; ta = {.04f, -.13f, 0}; fov = .165f; LC = {-4.6f, 3.4f, 3.4f}; LS = 1.3f; LE = 19; ENV = .16f; break;
  case 4: BG = yellow; ro = {0, .1f, 9}; ta = {.2f, -.1f, 0}; fov = .18f; LC = {-4.2f, 3.8f, 4.6f}; LS = 1.3f; LE = 17; break;
  case 8: BG = blue; ro = {0, .1f, 9}; ta = {.28f, .02f, 0}; fov = .19f; LC = {-4.2f, 3.8f, 4.6f}; LS = 1.3f; LE = 17; PC = {.55f, 1.3f, 1.8f}; PZ = nrm(v3(-.05f, 0, 1)); PY = rotZ(v3(0, 1, 0), .1f); PX = nrm(cross(PY, PZ)); PY = cross(PZ, PX); break;
  case 3: BG = yellow; ro = {-1.4f, 6.2f, 5.8f}; ta = {.32f, .3f, .12f}; fov = .262f; LC = {4.6f, 5.4f, -1.5f}; LS = .7f; LE = 60; for (int i = 0; i < 3; i++) { P[i] = {1.5f, .05f, -1.02f + i * 1.3f}; D[i] = nrm(v3(.62f, 1, -.1f)); } ap = .05f; break;
  case 6: BG = blue; ro = {.6f, 7, 4.2f}; ta = {0, 0, .1f}; fov = .24f; LC = {-4.6f, 4.6f, -2}; LS = .9f; LE = 38; P[0] = {-1.05f, .15f, 1.25f}; D[0] = nrm(v3(1, .0f, -.62f)); break;
  case 5: ro = {-4.4f, 5.2f, 8.4f}; ta = {.25f, .35f, .85f}; fov = .2f; LC = {-5, 5.6f, .6f}; LS = 1.f; LE = 34; ap = .04f; break;
  case 9: BG = blue; ro = {-.4f, 8.2f, 4.6f}; ta = {0, 0, .1f}; fov = .27f; LC = {4.6f, 5, -2.4f}; LS = .9f; LE = 40; P[0] = {1.f, .28f, 1.9f}; D[0] = nrm(v3(1, .0f, -.75f)); break;
  case 10: BG = blue; ro = {0, 4.4f, 8.6f}; ta = {0, 1.12f, 0}; fov = .225f; LC = {-4.6f, 6, 4.4f}; LS = 1.2f; LE = 24; break;
  }
  if (getenv("FOVK")) fov *= atof(getenv("FOVK")); if (getenv("PHONE")) { float a, b, d; sscanf(getenv("PHONE"), "%f,%f,%f", &a, &b, &d); PC = {a, b, PC.z}; PY = rotZ(v3(0, 1, 0), d); PX = nrm(cross(PY, PZ)); PY = cross(PZ, PX); } if (getenv("RO")) { sscanf(getenv("RO"), "%f,%f,%f,%f,%f,%f", &ro.x, &ro.y, &ro.z, &ta.x, &ta.y, &ta.z); }
  BG = hexc("BGC", BG); AC = hexc("ACC", AC); if (getenv("SUN")) { float a, b, d, l; sscanf(getenv("SUN"), "%f,%f,%f,%f", &a, &b, &d, &l); LC = {a, b, d}; LE = LE * LS * LS * l; LS = getenv("LSZ") ? atof(getenv("LSZ")) : .3f; LE = LE / (LS * LS); } if (getenv("ENVK")) ENV = atof(getenv("ENVK"));
  LN = nrm(lt - LC); LU = nrm(cross(LN, v3(0, 1, 0))); LW = cross(LU, LN); if (!fd) fd = len(ta - ro); V f = nrm(ta - ro), s = nrm(cross(f, v3(0, 1, 0))), u = cross(s, f);
  vector<unsigned char> out(W * H_ * 3); vector<V> im(W * H_), sm(W * H_);
#pragma omp parallel for schedule(dynamic, 8)
  for (int y = 0; y < H_; y++) for (int x = 0; x < W; x++) { R r{(unsigned long long)(y * W + x + 1) * 0x9E3779B97F4A7C15ull}; for (int i = 0; i < 4; i++) r.f(); V a = {0, 0, 0};
    for (int i = 0; i < spp; i++) { float px = (2 * (x + r.f()) / W - 1 - shx) * fov * asp, py = (1 - 2 * (y + r.f()) / H_ + shy) * fov; V d = nrm(f + s * px + u * py); V F = ro + d * (fd / dot(d, f)); float A = 6.28318f * r.f(), q = ap * sqrtf(r.f()); V o = ro + s * (q * cosf(A)) + u * (q * sinf(A)); V k = path(o, nrm(F - o), r); a = a + v3(fminf(k.x, 6), fminf(k.y, 6), fminf(k.z, 6)); }
    im[y * W + x] = {tone(a.x * ex / spp), tone(a.y * ex / spp), tone(a.z * ex / spp)}; }
  // 비슷한 조각끼리 평균을 내 잡티를 줄인다
  const float hh = c > 6 ? atof(v[6]) : .05f; const int K = 6, Q = 2;
#pragma omp parallel for schedule(dynamic, 8)
  for (int y = 0; y < H_; y++) for (int x = 0; x < W; x++) { V a = {0, 0, 0}; float w = 0; for (int j = -K; j <= K; j++) for (int i = -K; i <= K; i++) { int X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H_) continue; float d = 0; int n = 0; for (int l = -Q; l <= Q; l++) for (int k = -Q; k <= Q; k++) { int ax = x + k, ay = y + l, bx = X + k, by = Y + l; if (min(min(ax, ay), min(bx, by)) < 0 || max(ax, bx) >= W || max(ay, by) >= H_) continue; V e = im[ay * W + ax] - im[by * W + bx]; d += dot(e, e); n++; } float q = expf(-d / (n * 3 * hh * hh)); a = a + im[Y * W + X] * q; w += q; } sm[y * W + x] = a * (1 / w); }
  for (int y = 0; y < H_; y++) for (int x = 0; x < W; x++) { R r{(unsigned long long)(y * W + x + 7) * 0x9E3779B97F4A7C15ull}; for (int i = 0; i < 4; i++) r.f(); V a = sm[y * W + x]; float g = 0; unsigned char* o = &out[(y * W + x) * 3]; float q[3] = {a.x, a.y, a.z}; for (int i = 0; i < 3; i++) o[i] = clampf(q[i] + g, 0, 1) * 255 + .5f; }
  if (FILE* Z = fopen((string(v[4]) + ".f32").c_str(), "wb")) { fwrite(sm.data(), sizeof(V), sm.size(), Z); fclose(Z); }
  FILE* F = fopen(v[4], "wb"); fprintf(F, "P6 %d %d 255\n", W, H_); fwrite(out.data(), 1, out.size(), F); fclose(F);
}
