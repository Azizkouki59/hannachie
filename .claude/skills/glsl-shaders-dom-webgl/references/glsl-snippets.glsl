// =====================================================================
// glsl-snippets.glsl: production GLSL library (WebGL1/2-compatible)
// Paste the functions you need. All are pure; no globals required.
// =====================================================================

#define PI 3.141592653589793
#define TAU 6.283185307179586
float saturate(float x) { return clamp(x, 0.0, 1.0); }

// ---------------------------------------------------------------------
// 1. COVER-FIT UV: CSS object-fit: cover for a texture on a plane
//    uv: 0..1 plane uv · planeSize: plane px · imageSize: texture px
// ---------------------------------------------------------------------
vec2 getCoverUV(vec2 uv, vec2 planeSize, vec2 imageSize) {
  vec2 ratio = vec2(
    min((planeSize.x / planeSize.y) / (imageSize.x / imageSize.y), 1.0),
    min((planeSize.y / planeSize.x) / (imageSize.y / imageSize.x), 1.0)
  );
  return uv * ratio + (1.0 - ratio) * 0.5;
}
// Zoom around center (hover zoom without scaling the mesh): z > 1 zooms in
vec2 zoomUV(vec2 uv, float z) { return (uv - 0.5) / z + 0.5; }

// ---------------------------------------------------------------------
// 2. 3D SIMPLEX NOISE: Ashima Arts / Stefan Gustavson (MIT)
//    returns ~[-1, 1]
// ---------------------------------------------------------------------
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857; // 1/7
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

// Fractal Brownian motion: octaves 3–5 (each octave = 1 more snoise call; budget!)
float fbm(vec3 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * snoise(p); p = p * 2.02 + 17.0; a *= 0.5; }
  return v; // ~[-0.94, 0.94]
}

// ---------------------------------------------------------------------
// 3. CURL NOISE: divergence-free 3D flow (particles, smoke, hair)
//    curl(F) with F = three decorrelated snoise fields; finite differences
//    Cost: 12 snoise calls. Bake into a texture/FBO for >50k particles.
// ---------------------------------------------------------------------
vec3 snoiseVec3(vec3 x) {
  return vec3(snoise(x), snoise(x + vec3(123.4, -71.3, 19.1)), snoise(x + vec3(-41.7, 88.2, 251.9)));
}
vec3 curlNoise(vec3 p) {
  const float e = 0.1;
  vec3 dx = vec3(e, 0.0, 0.0), dy = vec3(0.0, e, 0.0), dz = vec3(0.0, 0.0, e);
  vec3 px0 = snoiseVec3(p - dx), px1 = snoiseVec3(p + dx);
  vec3 py0 = snoiseVec3(p - dy), py1 = snoiseVec3(p + dy);
  vec3 pz0 = snoiseVec3(p - dz), pz1 = snoiseVec3(p + dz);
  float x = (py1.z - py0.z) - (pz1.y - pz0.y);
  float y = (pz1.x - pz0.x) - (px1.z - px0.z);
  float z = (px1.y - px0.y) - (py1.x - py0.x);
  return normalize(vec3(x, y, z) / (2.0 * e));
}

// ---------------------------------------------------------------------
// 4. FRESNEL (Schlick-style rim). N, V normalized, view-space or world-space.
//    power 2–5: higher = thinner rim. Vertex: vNormal = normalMatrix * normal;
//    vViewDir = -normalize((modelViewMatrix * vec4(position,1.)).xyz)
// ---------------------------------------------------------------------
float fresnel(vec3 N, vec3 V, float power) {
  return pow(1.0 - saturate(dot(normalize(N), normalize(V))), power);
}
// Physically-based Schlick with F0 (0.04 dielectric, 0.9+ metal)
float fresnelSchlick(float cosTheta, float F0) {
  return F0 + (1.0 - F0) * pow(1.0 - saturate(cosTheta), 5.0);
}

// ---------------------------------------------------------------------
// 5. CHROMATIC ABERRATION / RGB SHIFT
//    dir: direction of shift (e.g. normalize(uv - 0.5) for radial, or
//    vec2(0., 1.) * sign(uVelocity) for scroll-driven). amount ~0.0–0.02
// ---------------------------------------------------------------------
vec3 rgbShift(sampler2D tex, vec2 uv, vec2 dir, float amount) {
  float r = texture2D(tex, uv + dir * amount).r;
  float g = texture2D(tex, uv).g;
  float b = texture2D(tex, uv - dir * amount).b;
  return vec3(r, g, b);
}
// Higher-quality spectral version (N taps, smoother fringes), N=6 ≈ 6 samples
vec3 spectralShift(sampler2D tex, vec2 uv, vec2 dir, float amount) {
  vec3 acc = vec3(0.0), w = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float t = float(i) / 5.0;                        // 0..1
    vec3 k = clamp(vec3(1.0 - 2.0 * t, 1.0 - abs(2.0 * t - 1.0), 2.0 * t - 1.0), 0.0, 1.0); // R→G→B weights
    acc += texture2D(tex, uv + dir * amount * (t - 0.5) * 2.0).rgb * k;
    w += k;
  }
  return acc / w;
}

// ---------------------------------------------------------------------
// 6. SCROLL-VELOCITY VERTEX BEND (vertex shader; plane with ~32x32 segs)
// ---------------------------------------------------------------------
// uniform float uVelocity;  // smoothed, normalized −1..1 (see lenis skill)
vec3 velocityBend(vec3 pos, vec2 uv, float velocity, float strength) {
  pos.y += sin(uv.x * PI) * velocity * strength;            // 2D bow (strength in px)
  pos.z += sin(uv.y * PI) * abs(velocity) * strength * 0.5;  // subtle depth curl (perspective cam)
  return pos;
}

// ---------------------------------------------------------------------
// 7. HOVER LIQUID RIPPLE (fragment). mouse in plane uv space (0..1)
// ---------------------------------------------------------------------
vec2 rippleUV(vec2 uv, vec2 mouse, float hover, float time, float aspect) {
  vec2 d = uv - mouse; d.x *= aspect;                 // round, not elliptical
  float len = length(d);
  float falloff = 1.0 - smoothstep(0.0, 0.45, len);
  float wave = sin(len * 28.0 - time * 4.0) * 0.012;
  return uv + normalize(d + 1e-5) * wave * falloff * hover;
}

// ---------------------------------------------------------------------
// 8. NOISE DISSOLVE REVEAL with glowing edge (fragment)
// ---------------------------------------------------------------------
vec4 noiseReveal(vec3 color, vec2 uv, float progress, float time, vec3 edgeColor) {
  float n = fbm(vec3(uv * 3.0, time * 0.1)) * 0.5 + 0.5;  // 0..1
  float p = progress * 1.2 - 0.1;                          // overscan so 0/1 are fully hidden/shown
  float edge = 0.06;
  float a = smoothstep(n - edge, n, p);
  float rim = smoothstep(n - edge, n - edge * 0.5, p) - smoothstep(n - edge * 0.5, n, p);
  return vec4(mix(color, edgeColor, rim), a);
}

// ---------------------------------------------------------------------
// 9. MOUSE-VELOCITY FLUID DISTORTION (ping-pong FBO "trail" pass)
//    Pass A (trail FBO, half-res, RG = velocity, B = density):
//      prev = texture(tPrev, uv - prev.rg * uAdvect)   // self-advection
//      prev *= uDissipation (0.96)
//      add gaussian splat at uMouse with value uMouseVel (px/frame normalized)
//    Pass B (image): uv += texture(tTrail, uv).rg * uStrength
// ---------------------------------------------------------------------
vec4 trailPass(sampler2D tPrev, vec2 uv, vec2 mouse, vec2 mouseVel, float aspect,
               float radius, float dissipation, float advect) {
  vec4 prev = texture2D(tPrev, uv - texture2D(tPrev, uv).rg * advect);
  prev *= dissipation;
  vec2 d = uv - mouse; d.x *= aspect;
  float splat = exp(-dot(d, d) / (radius * radius));       // gaussian
  prev.rg += mouseVel * splat;
  prev.b  += length(mouseVel) * splat;
  return clamp(prev, -1.0, 1.0);
}
vec2 fluidDistortUV(sampler2D tTrail, vec2 uv, float strength) {
  return uv - texture2D(tTrail, uv).rg * strength;          // strength ~0.02–0.08
}

// ---------------------------------------------------------------------
// 10. UTILITIES
// ---------------------------------------------------------------------
float remap(float v, float a, float b, float c, float d) { return c + (v - a) * (d - c) / (b - a); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// Film grain (animated, cheap): add after tone mapping, amount ~0.03–0.06
float grain(vec2 fragCoord, float time) { return hash12(fragCoord + fract(time) * 1000.0) - 0.5; }
// Vignette
float vignette(vec2 uv, float strength) { uv *= 1.0 - uv.yx; return pow(uv.x * uv.y * 15.0, strength); }
// Rounded-rect SDF mask (CSS border-radius on a GL plane). size/radius in px.
float roundedRectAlpha(vec2 uv, vec2 size, float radius) {
  vec2 p = (uv - 0.5) * size;
  vec2 q = abs(p) - (size * 0.5 - radius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  return 1.0 - smoothstep(-1.0, 1.0, d);   // 1px AA
}
