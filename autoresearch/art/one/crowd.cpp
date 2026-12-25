// 참가 안내의 그림: 40명이 3~4명씩 탁자에 둘러앉은 모형을 그리는 경로 추적기. 외부 모델이나 사진은 쓰지 않는다.
//   render.sh 가 부른다: ./crowd <줄마다 놓을 탁자 수, 예: 6,5> <크기> <표본 수> 출력.ppm [잡티 줄이기 세기]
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

enum { YELL, BLUE, WHITE, DARK, SCREEN, BACK, INK, P0, P1, P2 };
static V hexc(const char* k, unsigned h) { if (const char* s = getenv(k)) sscanf(s, "%x", &h); auto f = [](float s) { s /= 255; return s <= .04045f ? s / 12.92f : powf((s + .055f) / 1.055f, 2.4f); }; return {f(h >> 16), f((h >> 8) & 255), f(h & 255)}; }
static V PCOL[3]; static bool EYES = true;
struct H { float d; int m; };
static V BG = {0, 0, 0}; static inline H un(H a, H b) { return a.d < b.d ? a : b; }
struct T { float x, z, a; int n, pc, me, id; }; static vector<T> TB; static float LAST[4];
// 팔 없는 나무 인형. 몸은 위로 좁아지는 통, 머리는 공
static float doll(V p) { if (p.y > 1.9f) return len(p - v3(0, 1.3f, 0)) - .4f; float r = hypotf(p.x, p.z), y = p.y; float b = smax(r - mixf(.4f, .22f, sstep(-.1f, 1.05f, y)), fmaxf(y - .98f, .02f - y), .16f) * .94f; return smin(b, ell(p - v3(0, 1.3f, 0), v3(.385f, .37f, .38f)), .06f); }
static float eyes(V p) { return ell(v3(fabsf(p.x) - .135f, p.y - 1.33f, p.z - .345f), v3(.045f, .062f, .035f)); }
static H team(V p, const T& t) {
  H h = {1e9f, 0}; float r = hypotf(p.x, p.z);
  { float d = fmaxf(r - .86f, fabsf(p.y - .74f) - .045f); d = smax(r - .86f, fabsf(p.y - .74f) - .045f, .03f); d = fminf(d, fmaxf(r - .09f, p.y - .72f)); d = fminf(d, smax(r - .42f, p.y - .05f, .03f)); h = un(h, {d, WHITE}); }
  for (int i = 0; i < t.n; i++) { float a = t.a + 6.28318f * i / t.n; V q = p - v3(cosf(a) * 1.34f, 0, sinf(a) * 1.34f); float e = hypotf(q.x, q.z) - .42f; if (e > .5f) { h = un(h, {e - .1f, YELL}); continue; } h = un(h, {doll(q), P0 + (t.id * 2 + i + (i == 3)) % 3}); if (EYES && p.y > 1.f) { V f = rotY(q, a + 1.5708f); h = un(h, {eyes(f), INK}); } }
  for (int i = 0; i < t.n; i++) if (t.pc >> i & 1) { float a = t.a + 6.28318f * i / t.n; V q = rotY(p - v3(cosf(a) * .47f, .8f, sinf(a) * .47f), a + 1.5708f); // 사람 앞의 노트북, 화면은 사람 쪽
    float e = len(q) - .5f; if (e > .3f) { h = un(h, {e, DARK}); continue; }
    h = un(h, {box(q, v3(.3f, .018f, .2f), .012f), DARK}); V s = rotX(q - v3(0, .015f, .2f), -.3f) - v3(0, .2f, 0); H sc = {box(s, v3(.3f, .2f, .015f), .01f), DARK}; if (s.z < -.006f && fabsf(s.x) < .272f && fabsf(s.y) < .172f) sc.m = SCREEN; h = un(h, sc); }
  return h;
}
static bool MENTOR = false; static float MX = -2.7f, MZ = .5f, MS = 1.22f; // 멘토: 탁자 쪽을 보고 선 조금 큰 인형
static H scene(V p) {
  H h = {p.y, BACK};
  if (MENTOR) { V q = v3(p.x - MX, p.y, p.z - MZ) * (1 / MS); float e = fmaxf(hypotf(q.x, q.z) - .6f, p.y - 2.2f); if (e > .35f) h = un(h, {e, DARK}); else { h = un(h, {doll(q) * MS, BLUE}); V f = rotY(q, atan2f(MZ, MX) + 1.5708f); h = un(h, {eyes(f) * MS, INK}); } }
  for (const T& t : TB) { V q = {p.x - t.x, p.y, p.z - t.z}; float e = fmaxf(hypotf(q.x, q.z) - 1.8f, p.y - 1.72f); if (e > .35f) { if (e < h.d) h = {e, YELL}; continue; } h = un(h, team(q, t)); }
  return h;
}
struct M { V a; float gloss, rough; V e; };
static M mat(int m, V p) {
  M r = {{.84f, .84f, .84f}, 1, .12f, {0, 0, 0}};
  switch (m) {
  case YELL: r.a = {.98f, .6f, .004f}; break;
  case BLUE: r.a = {.004f, .095f, .62f}; break;
  case WHITE: r.a = {.86f, .865f, .875f}; break;
  case DARK: r.a = {.03f, .03f, .035f}; break;
  case INK: r.a = {.006f, .006f, .008f}; r.rough = .05f; break;
  case SCREEN: r.a = {.02f, .02f, .02f}; r.e = {.5f, .75f, 1.6f}; r.rough = .03f; break;
  case P0: case P1: case P2: r.a = PCOL[m - P0]; r.rough = .3f; break;
  case BACK: r.a = BG; r.rough = .05f; if (BG.x > 0) r.gloss = 0; break;
  }
  return r;
}
// ---------- 빛과 카메라 ----------
static V LC = {-3.5f, 5.5f, 4}, LU, LW, LN; static float LE = 14, ENV = .5f, LS = 1.6f;
static float march(V o, V d, float tmax, int& m, int steps, float e0) { float t = e0 * 4; if (tmax > 90) t = 30; for (int i = 0; i < steps; i++) { H h = scene(o + d * t); if (h.d < e0 * (1 + t * .3f)) { m = h.m; return t; } t += h.d * .82f; if (t > tmax) break; } return -1; }
static V normal(V p) { const float e = .0012f; V k1 = {1, -1, -1}, k2 = {-1, -1, 1}, k3 = {-1, 1, -1}, k4 = {1, 1, 1}; return nrm(k1 * scene(p + k1 * e).d + k2 * scene(p + k2 * e).d + k3 * scene(p + k3 * e).d + k4 * scene(p + k4 * e).d); }
static V envc(V d) { float k = ENV * (.55f + .45f * d.y); return {k * .97f, k, k * 1.05f}; }
static bool FIRST = false; static int SI = 0; static float SO[3];
#pragma omp threadprivate(FIRST, SI, SO)
static float qmc(int k, float g) { float x = SO[k] + SI * g; return x - floorf(x); }   // 한 화소의 표본끼리 고르게 퍼지게 해서 그림자 가장자리의 잡티를 줄인다
static V path(V o, V d, R& r) {
  V L = {0, 0, 0}, T = {1, 1, 1}; bool spec = true, FLOOR = false, lit = false;
  for (int b = 0; b < 5; b++) {
    int m = 0; float t = march(o, d, b ? 40 : 100, m, b ? 90 : 190, b ? .0018f : .0008f); if (!b) FIRST = t > 0 && m != BACK;
    if (spec && b && !FLOOR) { float den = dot(d, LN); if (den < 0) { float tl = dot(LC - o, LN) / den; if (tl > 0 && (t < 0 || tl < t)) { V q = o + d * tl - LC; if (fabsf(dot(q, LU)) < LS && fabsf(dot(q, LW)) < LS) { L = L + T * fminf(LE, 3.f); break; } } } }
    if (t < 0) { if (!FLOOR) L = L + T * envc(d); break; }
    V p = o + d * t, n = normal(p); if (dot(n, d) > 0) n = n * -1.f; M k = mat(m, p); if (m == BACK && !spec && b) break; FLOOR = false; if (spec || b == 0) L = L + T * k.e * (b ? .35f : 1.f);
    if (k.gloss > 0) { float c = clampf(-dot(n, d), 0, 1), F = .04f + .96f * powf(1 - c, 5); float pr = b ? F : fmaxf(F, .1f); if ((b ? r.f() : qmc(0, .61803399f)) < pr) { T = T * (F / pr); if (m == BACK) { FLOOR = true; T = T * 2.2f; } V u = {r.f() * 2 - 1, r.f() * 2 - 1, r.f() * 2 - 1}; d = nrm(d - n * (2 * dot(d, n)) + u * k.rough); if (dot(d, n) < 0) d = d - n * (2 * dot(d, n)); o = p + n * .004f; spec = true; continue; } T = T * ((1 - F) / (1 - pr)); }
    T = T * k.a;
    { const float g1 = lit ? r.f() : qmc(1, .75487767f), g2 = lit ? r.f() : qmc(2, .56984029f); lit = true; V q = LC + LU * ((g1 * 2 - 1) * LS) + LW * ((g2 * 2 - 1) * LS), l = q - p; float D2 = dot(l, l), dl = sqrtf(D2); l = l * (1 / dl); float c = dot(n, l), cl = -dot(LN, l); if (c > 0 && cl > 0) { int mm; if (march(p + n * .004f, l, dl, mm, 80, .0018f) < 0) L = L + T * (LE * c * cl * 4 * LS * LS / (D2 * 3.14159f)); } }
    float a = 6.28318f * r.f(), z = r.f() * 2 - 1, s = sqrtf(1 - z * z); d = nrm(n * 1.0001f + v3(s * cosf(a), s * sinf(a), z)); o = p + n * .004f; spec = false;
    if (b > 1) { float q = fmaxf(T.x, fmaxf(T.y, T.z)); if (r.f() > q) break; T = T * (1 / q); }
  }
  return L;
}
static bool LINT = false;
static float tone(float x) { x = fmaxf(x, 0); if (LINT) return x <= .0031308f ? 12.92f * x : 1.055f * powf(x, 1 / 2.4f) - .055f; x = x * (1 + x * .02f) / (1 + x * .24f) * 1.13f; x = clampf(x, 0, 1); return x <= .0031308f ? 12.92f * x : 1.055f * powf(x, 1 / 2.4f) - .055f; }
int main(int c, char** v) {
  // 탁자 놓기: "6,5" 처럼 줄마다 몇 개인지 적는다. 네 명 일곱 팀, 세 명 네 팀이면 40명
  int W = 0, H_ = 0; sscanf(v[2], "%dx%d", &W, &H_); int spp = atoi(v[3]); const float asp = float(W) / H_; auto E = [](const char* k, float d) { return getenv(k) ? (float)atof(getenv(k)) : d; };
  { static const int N[11] = {4, 3, 4, 4, 3, 4, 4, 4, 3, 4, 3}; static const int PC[11] = {5, 2, 10, 5, 4, 5, 10, 5, 1, 10, 5}; const float DX = E("DX", 3.9f), DZ = E("DZ", 3.7f); int k = 0, row = 0, ME = E("ME", 8); vector<int> rows; for (char* s = strtok(strdup(v[1]), ","); s; s = strtok(0, ",")) rows.push_back(atoi(s));
    for (int n : rows) { for (int i = 0; i < n; i++, k++) TB.push_back({(i - (n - 1) * .5f) * DX + (hsh(k + 3) - .5f) * .34f, (row - (rows.size() - 1) * .5f) * DZ + (hsh(k + 31) - .5f) * .4f, k == ME ? E("MA", -2.1f) : N[k] == 4 ? .785f + (hsh(k + 9) - .5f) * .7f : -1.57f + (hsh(k + 9) - .5f) * 1.1f, N[k], PC[k] & ((1 << N[k]) - 1), k == ME ? 0 : -1, k}); row++; } int all = 0; for (auto& t : TB) all += t.n; fprintf(stderr, "%d명\n", all); }
  if (getenv("MENTOR")) { MENTOR = true; MX = E("MX", MX); MZ = E("MZ", MZ); }
  V ro, ta = {E("TAX", 0), E("TAY", .4f), E("TAZ", 0)}; const float shx = 0, el = E("EL", .72f), D = E("DIST", 60); float fov = E("FOV", .1f), ap = .0f, fd = 0, ex = E("EX", 1); V lt = {0, 0, 0};
  ro = ta + v3(0, sinf(el), cosf(el)) * D; LC = {E("LX", 20), E("LY", 26), E("LZ", -8)}; LS = E("LSZ", 1.2f); LE = E("LE", 34) * 30.25f / (LS * LS); ENV = E("ENVK", .5f); PCOL[0] = hexc("C0", 0xff9ec4); PCOL[1] = hexc("C1", 0xff4b2b); PCOL[2] = hexc("C2", 0x2f55ff); EYES = !getenv("NOEYES"); const bool EMPTY = false; (void)EMPTY; const float TMAX = D + 40; (void)TMAX;
  LN = nrm(lt - LC); LU = nrm(cross(LN, v3(0, 1, 0))); LW = cross(LU, LN); if (!fd) fd = len(ta - ro); V f = nrm(ta - ro), s = nrm(cross(f, v3(0, 1, 0))), u = cross(s, f);
  vector<unsigned char> out(W * H_ * 3); vector<V> im(W * H_), sm(W * H_); vector<float> al(W * H_, 1.f); const bool ALPHA = getenv("ALPHA"); const bool WHT = getenv("WHT"); if (WHT) { LINT = true; ex *= .3f; } if (ALPHA || WHT) { BG = hexc("BGC", 0xe7e7e7); BG = BG * .92f; }
#pragma omp parallel for schedule(dynamic, 8)
  for (int y = 0; y < H_; y++) for (int x = 0; x < W; x++) { R r{(unsigned long long)(y * W + x + 1) * 0x9E3779B97F4A7C15ull}; for (int i = 0; i < 4; i++) r.f(); V a = {0, 0, 0}; int hit = 0; for (float& q : SO) q = r.f();
    for (int i = 0; i < spp; i++) { SI = i; float px = (2 * (x + r.f()) / W - 1 - shx) * fov * asp, py = (1 - 2 * (y + r.f()) / H_) * fov; V d = nrm(f + s * px + u * py); V F = ro + d * (fd / dot(d, f)); float A = 6.28318f * r.f(), q = ap * sqrtf(r.f()); V o = ro + s * (q * cosf(A)) + u * (q * sinf(A)); V k = path(o, nrm(F - o), r); if (ALPHA) { if (!FIRST) continue; hit++; } if (WHT) hit += FIRST; a = a + v3(fminf(k.x, 6), fminf(k.y, 6), fminf(k.z, 6)); }
    if (ALPHA) { al[y * W + x] = float(hit) / spp; if (!hit) { im[y * W + x] = {1, 1, 1}; continue; } a = a * (float(spp) / hit); }
    if (WHT) al[y * W + x] = float(hit) / spp; im[y * W + x] = {tone(a.x * ex / spp), tone(a.y * ex / spp), tone(a.z * ex / spp)}; }
  // 비슷한 조각끼리 평균을 내 잡티를 줄인다
  const float hh = c > 5 ? atof(v[5]) : .05f; const int K = 6, Q = 2;
#pragma omp parallel for schedule(dynamic, 8)
  for (int y = 0; y < H_; y++) for (int x = 0; x < W; x++) { V a = {0, 0, 0}; float w = 0; for (int j = -K; j <= K; j++) for (int i = -K; i <= K; i++) { int X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H_) continue; float d = 0; int n = 0; for (int l = -Q; l <= Q; l++) for (int k = -Q; k <= Q; k++) { int ax = x + k, ay = y + l, bx = X + k, by = Y + l; if (min(min(ax, ay), min(bx, by)) < 0 || max(ax, bx) >= W || max(ay, by) >= H_) continue; V e = im[ay * W + ax] - im[by * W + bx]; d += dot(e, e); n++; } float q = expf(-d / (n * 3 * hh * hh)); a = a + im[Y * W + X] * q; w += q; } sm[y * W + x] = a * (1 / w); }
  for (int y = 0; y < H_; y++) for (int x = 0; x < W; x++) { R r{(unsigned long long)(y * W + x + 7) * 0x9E3779B97F4A7C15ull}; for (int i = 0; i < 4; i++) r.f(); V a = sm[y * W + x]; float g = 0; unsigned char* o = &out[(y * W + x) * 3]; float q[3] = {a.x, a.y, a.z}; for (int i = 0; i < 3; i++) o[i] = clampf(q[i] + g, 0, 1) * 255 + .5f; }
  if (FILE* Z = fopen((string(v[4]) + ".f32").c_str(), "wb")) { fwrite(sm.data(), sizeof(V), sm.size(), Z); fclose(Z); }
  if (ALPHA || WHT) { FILE* A = fopen((string(v[4]) + ".a32").c_str(), "wb"); fwrite(al.data(), 4, al.size(), A); fclose(A); }
  FILE* F = fopen(v[4], "wb"); fprintf(F, "P6 %d %d 255\n", W, H_); fwrite(out.data(), 1, out.size(), F); fclose(F);
}
