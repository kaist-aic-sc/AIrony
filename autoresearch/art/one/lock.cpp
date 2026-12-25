// 첫 화면 글자를 색종이 위에 놓인 두꺼운 조각으로 그리는 경로 추적기.
//   ./lock 틀.json값들은 인자로: ./lock <ai.pgm> <tx.pgm> <한 줄 글자의 픽셀 수(틀)> <가로> <세로> <표본 수> <c1> <c2> <pad> <W> <출력.f32>
// 출력은 화소마다 float 네 개: 글자색(이미 덮은 만큼 곱한 값) 셋과, 바탕에 곱할 밝기 비율 및 덮은 정도를 담은 두 장
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <cstring>
#include <string>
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
static inline float sstep(float a, float b, float x) { x = clampf((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
struct R { unsigned long long s; float f() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return (s >> 40) * (1.f / 16777216.f); } };
struct G { int w, h; float u; vector<float> d; };          // u: 한 칸의 실제 길이
static void edt1(vector<float>& f, int w, int h) {
  int n = max(w, h);
#pragma omp parallel
  { vector<float> d(n), z(n + 1), g(n); vector<int> v(n);
    auto run = [&](size_t o, size_t st, int n) { for (int i = 0; i < n; i++) g[i] = f[o + i * st]; int k = 0; v[0] = 0; z[0] = -1e20f; z[1] = 1e20f; for (int q = 1; q < n; q++) { double s; for (;;) { s = ((double)(g[q]) + (double)q * q - ((double)g[v[k]] + (double)v[k] * v[k])) / (2. * q - 2. * v[k]); if (s <= z[k] && k > 0) k--; else break; } k++; v[k] = q; z[k] = s; z[k + 1] = 1e20f; } k = 0; for (int q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (float)(q - v[k]) * (q - v[k]) + g[v[k]]; } for (int i = 0; i < n; i++) f[o + i * st] = d[i]; };
#pragma omp for
    for (int i = 0; i < w; i++) run(i, w, h);
#pragma omp for
    for (int i = 0; i < h; i++) run((size_t)i * w, 1, w); }
}
static G load(const char* p, float px) { FILE* f = fopen(p, "rb"); int w, h, m; if (!f || fscanf(f, "P5 %d %d %d", &w, &h, &m) != 3) exit(2); fgetc(f); vector<unsigned char> b((size_t)w * h); if (!fread(b.data(), 1, b.size(), f)) exit(2); fclose(f);
  vector<float> a(b.size()), c(b.size()); for (size_t i = 0; i < b.size(); i++) { a[i] = b[i] > 127 ? 0 : 1e9f; c[i] = b[i] > 127 ? 1e9f : 0; } edt1(a, w, h); edt1(c, w, h);
  vector<float> s(b.size()); for (size_t i = 0; i < b.size(); i++) { float e = b[i] / 255.f; s[i] = b[i] > 0 && b[i] < 255 ? .5f - e : (b[i] > 127 ? .5f - sqrtf(c[i]) : sqrtf(a[i]) - .5f); }
  int W = w / 2, H = h / 2; G g{W, H, 2.f / px, vector<float>((size_t)W * H)}; for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { size_t i = (size_t)(2 * y) * w + 2 * x; g.d[(size_t)y * W + x] = (s[i] + s[i + 1] + s[i + w] + s[i + w + 1]) * .25f / px; }
  // 비스듬한 획의 옆면에 화소 계단이 줄무늬로 보이지 않게 거리장을 조금 부드럽게 한다
  const int r = 5; float k[2 * r + 1], z = 0; for (int i = -r; i <= r; i++) z += k[i + r] = expf(-i * i / (2 * 1.7f * 1.7f)); vector<float> q(g.d.size());
#pragma omp parallel for
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { float v = 0; for (int i = -r; i <= r; i++) v += k[i + r] * g.d[(size_t)y * W + min(max(x + i, 0), W - 1)]; q[(size_t)y * W + x] = v / z; }
#pragma omp parallel for
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { float v = 0; for (int i = -r; i <= r; i++) v += k[i + r] * q[(size_t)min(max(y + i, 0), H - 1) * W + x]; g.d[(size_t)y * W + x] = v / z; }
  return g; }
static G A, T; static float PAD, C1, C2, HA = .30f, HT = .13f, RA = .045f, RT = .028f;
static inline float at(const G& g, float x, float y) { float X = (x + PAD) / g.u - .5f, Y = (y + PAD) / g.u - .5f, cx = clampf(X, 0, g.w - 1.001f), cy = clampf(Y, 0, g.h - 1.001f); int i = cx, j = cy; float a = cx - i, b = cy - j; const float* p = &g.d[(size_t)j * g.w + i]; return mixf(mixf(p[0], p[1], a), mixf(p[g.w], p[g.w + 1], a), b) + hypotf(X - cx, Y - cy) * g.u; }
static inline float slab(float g, float z, float h, float r) { float a = g + r, b = fabsf(z - h * .5f) - h * .5f + r; return fminf(fmaxf(a, b), 0) + hypotf(fmaxf(a, 0), fmaxf(b, 0)) - r; }
static bool EMPTY = false;
static inline float obj(V p) { float d = 1e9f; if (EMPTY) return 9.f; if (p.z < HA + 2) { d = slab(at(A, p.x, p.y), p.z, HA, RA); if (HT > 0) d = fminf(d, slab(at(T, p.x, p.y), p.z, HT, RT)); } else d = p.z - HA; return d; }
static float ENV = .55f, LE = 12, LS = 2.2f; static V LC = {9.f, -7.f, 10}, LN, LU, LW;
// 천장과 벽: 오른쪽 위에 큰 창이 있는 방
static V envc(V d) { float k = ENV * (.35f + .65f * fmaxf(d.z, 0)); float w = sstep(.25f, .75f, dot(d, nrm(v3(.55f, -.62f, .56f)))); k += w * .9f; return v3(k * 1.0f, k, k * 1.02f); }
static float march(V o, V d, float tmax, int steps, float e0) { float t = 0; for (int i = 0; i < steps; i++) { V p = o + d * t; if (p.z > HA + .02f && d.z > 0) return -1; float h = obj(p); if (h < e0) return t; t += h * .92f; if (t > tmax) break; } return -1; }
static V normal(V p) { const float e = .004f; V k1 = {1, -1, -1}, k2 = {-1, -1, 1}, k3 = {-1, 1, -1}, k4 = {1, 1, 1}; return nrm(k1 * obj(p + k1 * e) + k2 * obj(p + k2 * e) + k3 * obj(p + k3 * e) + k4 * obj(p + k4 * e)); }
static V BAND[3]; static inline V floorA(float y) { return y < C1 ? BAND[0] : y < C2 ? BAND[1] : BAND[2]; }
static V ink = {.0045f, .0045f, .0055f}; static float ROUGH = .22f, GL = 1;
// 바닥과 글자 중 먼저 닿는 곳. 1 글자, 0 바닥, -1 하늘
static int hit(V o, V d, float& t) { float tf = d.z < 0 ? -o.z / d.z : 1e9f; t = march(o, d, fminf(tf, 60.f), 160, .0009f); if (t >= 0 && t < tf) return 1; if (tf < 1e8f) { t = tf; return 0; } return -1; }
static V direct(V p, V n, R& r) { V q = LC + LU * ((r.f() * 2 - 1) * LS) + LW * ((r.f() * 2 - 1) * LS), l = q - p; float D2 = dot(l, l), dl = sqrtf(D2); l = l * (1 / dl); float c = dot(n, l), cl = -dot(LN, l); if (c <= 0 || cl <= 0) return {0, 0, 0}; if (march(p + n * .003f, l, dl, 90, .0009f) >= 0) return {0, 0, 0}; float k = LE * c * cl * 160.f / (D2 * 3.14159f); return {k * 1.0f, k * .985f, k * .96f}; }
static V path(V o, V d, R& r, int depth) {
  V L = {0, 0, 0}, W = {1, 1, 1}; bool spec = false;
  for (int b = 0; b < depth; b++) { float t; int m = hit(o, d, t);
    if (spec) { float den = dot(d, LN); if (den < 0) { float tl = dot(LC - o, LN) / den; if (tl > 0 && (m < 0 || tl < t)) { V q = o + d * tl - LC; if (fabsf(dot(q, LU)) < LS && fabsf(dot(q, LW)) < LS) { L = L + W * 5.f; break; } } } }
    if (m < 0) { L = L + W * envc(d); break; }
    V p = o + d * t; V n = m ? normal(p) : v3(0, 0, 1); V a = m ? ink : floorA(p.y); spec = false;
    if (m) { float c = clampf(-dot(n, d), 0, 1), F = .045f + .955f * powf(1 - c, 5) * .8f; float pr = fmaxf(F, ink.y > .2f ? .1f : .6f); if (r.f() < pr) { W = W * (F / pr); V u; do u = {r.f() * 2 - 1, r.f() * 2 - 1, r.f() * 2 - 1}; while (dot(u, u) > 1); d = nrm(d - n * (2 * dot(d, n)) + u * ROUGH); if (dot(d, n) < 0) d = d - n * (2 * dot(d, n)); o = p + n * .003f; spec = true; continue; } W = W * ((1 - F) / (1 - pr)); }
    W = W * a; L = L + W * direct(p, n, r);
    float an = 6.28318f * r.f(), z = r.f() * 2 - 1, s = sqrtf(1 - z * z); d = nrm(n * 1.0001f + v3(s * cosf(an), s * sinf(an), z)); o = p + n * .003f; }
  return L;
}
static float en(const char* k, float d) { const char* s = getenv(k); return s ? atof(s) : d; }
int main(int c, char** v) {
  float px = atof(v[3]); int W = atoi(v[4]), H = atoi(v[5]), spp = atoi(v[6]); C1 = atof(v[7]); C2 = atof(v[8]); PAD = atof(v[9]); float LW_ = atof(v[10]); A = load(v[1], px); T = load(v[2], px);
  EMPTY = getenv("EMPTY"); HA = en("HA", HA); HT = en("HT", HT); RA = en("RA", RA); RT = en("RT", RT); ENV = en("ENV", ENV); LE = en("LE", LE); LS = en("LS", LS); ROUGH = en("ROUGH", ROUGH);
  auto lin = [](int h) { auto f = [](float s) { s /= 255; return s <= .04045f ? s / 12.92f : powf((s + .055f) / 1.055f, 2.4f); }; return V{f(h >> 16), f((h >> 8) & 255), f(h & 255)}; };
  const char* B = getenv("BANDS"); unsigned b0 = 0xffffff, b1 = 0xff4b2b, b2 = 0xb9f0d0; if (B) sscanf(B, "%x,%x,%x", &b0, &b1, &b2); BAND[0] = lin(b0) * .86f; BAND[1] = lin(b1) * .86f; BAND[2] = lin(b2) * .86f;
  const char* I = getenv("INK"); if (I) { unsigned q; sscanf(I, "%x", &q); ink = lin(q) * .86f; }
  float WW = LW_ + 2 * PAD, u = WW / W, HH = H * u, cx = LW_ / 2, cy = HH / 2 - PAD, D = en("DIST", 15); V tgt = {cx, cy, 0}; LC = {cx + en("LX", 7.5f), cy - en("LY", 8.f), en("LZ", 9.f)}; LN = nrm(tgt - LC); LU = nrm(cross(LN, v3(0, 0, 1))); LW = cross(LU, LN);
  { float s = LS; LS = s; LE *= 1; }
  vector<float> out((size_t)W * H * 8);
#pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { R r{(unsigned long long)((size_t)y * W + x + 1) * 0x9E3779B97F4A7C15ull}; for (int i = 0; i < 4; i++) r.f(); V a = {0, 0, 0}, fl = {0, 0, 0}; int na = 0, nf = 0;
    for (int i = 0; i < spp; i++) { V q = {(x + r.f()) * u - PAD, (y + r.f()) * u - PAD, 0}, o = {cx, cy, D}; V d = nrm(q - o); float t; V O = o + d * ((D - HA - .01f) / -d.z); int m = hit(O, d, t);
      if (m == 1) { V k = path(O, d, r, 4); a = a + v3(fminf(k.x, 14), fminf(k.y, 14), fminf(k.z, 14)); na++; }
      else { V p = O + d * t, n = {0, 0, 1}; V k = direct(p, n, r); float an = 6.28318f * r.f(), z = r.f() * 2 - 1, s = sqrtf(1 - z * z); V d2 = nrm(n * 1.0001f + v3(s * cosf(an), s * sinf(an), z)); k = k + path(p + n * .003f, d2, r, 2); fl = fl + k; nf++; } }
    float* o = &out[((size_t)y * W + x) * 8]; o[0] = a.x / spp; o[1] = a.y / spp; o[2] = a.z / spp; o[3] = float(na) / spp; if (nf) { o[4] = fl.x / nf; o[5] = fl.y / nf; o[6] = fl.z / nf; } o[7] = float(nf) / spp; }
  FILE* F = fopen(v[11], "wb"); fwrite(out.data(), 4, out.size(), F); fclose(F);
}
