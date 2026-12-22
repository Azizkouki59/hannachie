import { useEffect, useRef } from "react";

/**
 * Lichtfeld hinter dem Hero: ein kleiner WebGL-Shader (Simplex-Noise mit
 * Domain-Warping), der weiches Kobalt-Licht langsam wandern lässt. Auf
 * Geräten mit Maus folgt ein schwacher Lichtschein dem Zeiger.
 *
 * Budget und Schutz:
 * - Start erst nach `load` und im Leerlauf: LCP und erste Eingaben bleiben frei.
 * - Rendert mit halber Auflösung und höchstens 30 fps, pausiert außerhalb des
 *   sichtbaren Bereichs und im Hintergrund-Tab.
 * - Wird ein Gerät zu langsam, bleibt das letzte Bild stehen.
 * - "Bewegung reduzieren", Datensparmodus oder kein WebGL: der CSS-Verlauf
 *   von `.hero-stage` bleibt allein sichtbar, nichts fehlt.
 * - Deckkraft höchstens 0,18, damit der weiße Text kontrastreich bleibt.
 */

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseAmt;
varying vec2 vUv;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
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
  float n_ = 0.142857142857;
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

float fbm2(vec3 p) { return 0.5 * snoise(p) + 0.25 * snoise(p * 2.02 + 17.0); }
float fbm3(vec3 p) { return fbm2(p) + 0.125 * snoise(p * 4.08 + 31.0); }

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 p = vec2(vUv.x * aspect, vUv.y);
  float t = uTime * 0.035;

  // Domain-Warping: das Rauschen verschiebt seine eigenen Koordinaten,
  // dadurch fließt das Licht statt zu flackern.
  vec2 q = vec2(fbm2(vec3(p * 1.1, t)), fbm2(vec3(p * 1.1 + 5.2, t)));
  float n = fbm3(vec3(p * 1.3 + q * 1.2, t * 1.3));
  float field = smoothstep(-0.05, 0.75, n);

  // Mehr Licht rechts und unten (hinter dem Porträt), weniger hinter der Überschrift.
  float bias = 0.45 + 0.55 * smoothstep(0.15, 0.95, vUv.x) * (1.0 - 0.35 * vUv.y);
  vec3 kobaltLight = vec3(0.56, 0.69, 0.94);
  vec3 gold = vec3(0.95, 0.74, 0.29);
  float goldMix = smoothstep(0.55, 0.95, n) * smoothstep(0.6, 0.0, vUv.y) * 0.35;
  vec3 col = mix(kobaltLight, gold, goldMix);
  float a = field * bias * 0.16;

  // Zeiger-Lichtschein (nur Maus), gaußförmig, rundes Profil.
  vec2 d = vUv - uMouse;
  d.x *= aspect;
  float glow = exp(-dot(d, d) / 0.045) * uMouseAmt * 0.10;
  col = mix(col, kobaltLight, glow / max(a + glow, 1e-4));
  a = min(a + glow, 0.18);

  // Dithering gegen Farbstufen in dunklen Verläufen.
  a += (hash12(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  a = clamp(a, 0.0, 1.0);
  gl_FragColor = vec4(col * a, a);
}`;

const RESOLUTION_SCALE = 0.5;
const FRAME_INTERVAL_MS = 1000 / 30;
const SLOW_FRAME_MS = 60;
const SLOW_FRAME_LIMIT = 45;

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function HeroLightField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return undefined;

    let disposed = false;
    let teardown: (() => void) | null = null;

    const start = () => {
      if (disposed) return;
      const gl = canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      });
      if (!gl) return;

      const vs = compile(gl, gl.VERTEX_SHADER, VERT);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
      const program = gl.createProgram();
      if (!vs || !fs || !program) return;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return;
      }
      gl.useProgram(program);

      // Ein Dreieck, das den ganzen Bildschirm deckt (günstiger als zwei).
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(program, "aPos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      const uRes = gl.getUniformLocation(program, "uRes");
      const uTime = gl.getUniformLocation(program, "uTime");
      const uMouse = gl.getUniformLocation(program, "uMouse");
      const uMouseAmt = gl.getUniformLocation(program, "uMouseAmt");

      // Layout-Werte nur bei Größenänderung lesen, nie im Frame.
      let cssW = 1;
      let cssH = 1;
      let docTop = 0;
      let docLeft = 0;
      const measure = () => {
        const rect = canvas.getBoundingClientRect();
        cssW = Math.max(1, rect.width);
        cssH = Math.max(1, rect.height);
        docTop = rect.top + window.scrollY;
        docLeft = rect.left + window.scrollX;
        canvas.width = Math.max(1, Math.round(cssW * RESOLUTION_SCALE));
        canvas.height = Math.max(1, Math.round(cssH * RESOLUTION_SCALE));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uRes, cssW, cssH);
      };
      measure();
      const resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(canvas);

      // Zeiger: der Handler speichert nur, der Frame interpoliert.
      const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      const mouse = { x: 0.75, y: 0.5, tx: 0.75, ty: 0.5, amt: 0, tamt: 0 };
      const onPointerMove = (e: PointerEvent) => {
        mouse.tx = (e.pageX - docLeft) / cssW;
        mouse.ty = 1 - (e.pageY - docTop) / cssH;
        mouse.tamt = mouse.ty >= 0 && mouse.ty <= 1 ? 1 : 0;
      };
      const onPointerLeave = () => {
        mouse.tamt = 0;
      };
      if (finePointer) {
        window.addEventListener("pointermove", onPointerMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", onPointerLeave);
      }

      let raf = 0;
      let visible = true;
      let last = 0;
      let elapsed = 0;
      let slowFrames = 0;
      let frozen = false;
      let shown = false;

      const draw = (dt: number) => {
        elapsed = (elapsed + dt / 1000) % 1000;
        mouse.x += (mouse.tx - mouse.x) * 0.08;
        mouse.y += (mouse.ty - mouse.y) * 0.08;
        mouse.amt += (mouse.tamt - mouse.amt) * 0.06;
        gl.uniform1f(uTime, elapsed);
        gl.uniform2f(uMouse, mouse.x, mouse.y);
        gl.uniform1f(uMouseAmt, mouse.amt);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!shown) {
          shown = true;
          canvas.dataset.ready = "true";
        }
      };

      const tick = (now: number) => {
        raf = 0;
        if (!visible || frozen || document.hidden) return;
        raf = requestAnimationFrame(tick);
        if (!last) {
          last = now;
          draw(0);
          return;
        }
        const dt = now - last;
        if (dt < FRAME_INTERVAL_MS) return;
        last = now;
        // Zu langsames Gerät: letztes Bild stehen lassen, GPU freigeben.
        slowFrames = dt > SLOW_FRAME_MS ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames > SLOW_FRAME_LIMIT) {
          frozen = true;
          return;
        }
        draw(Math.min(dt, 100));
      };
      const resume = () => {
        if (!raf && visible && !frozen && !document.hidden) {
          last = 0;
          raf = requestAnimationFrame(tick);
        }
      };

      const io = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          resume();
        },
        { rootMargin: "80px 0px" }
      );
      io.observe(canvas);
      document.addEventListener("visibilitychange", resume);

      const onLost = (e: Event) => {
        e.preventDefault();
        frozen = true;
        delete canvas.dataset.ready;
      };
      canvas.addEventListener("webglcontextlost", onLost);

      resume();

      teardown = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        resizeObserver.disconnect();
        document.removeEventListener("visibilitychange", resume);
        canvas.removeEventListener("webglcontextlost", onLost);
        if (finePointer) {
          window.removeEventListener("pointermove", onPointerMove);
          document.documentElement.removeEventListener("pointerleave", onPointerLeave);
        }
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      };
    };

    const w = window as IdleWindow;
    let idleId = 0;
    let timerId = 0;
    const schedule = () => {
      if (w.requestIdleCallback) idleId = w.requestIdleCallback(start, { timeout: 2000 });
      else timerId = window.setTimeout(start, 600);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      disposed = true;
      window.removeEventListener("load", schedule);
      if (idleId) w.cancelIdleCallback?.(idleId);
      if (timerId) window.clearTimeout(timerId);
      teardown?.();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="hero-light-field" />;
}
