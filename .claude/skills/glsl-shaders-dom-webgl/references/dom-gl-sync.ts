// dom-gl-sync.ts: OGL engine mapping <img data-gl> elements to WebGL planes.
// One canvas, one clock (gsap.ticker), cached rects, culling, disposal.
import { Renderer, Camera, Transform, Plane, Program, Mesh, Texture, Vec2 } from 'ogl';
import gsap from 'gsap';
import type Lenis from 'lenis';

const vertex = /* glsl */ `
attribute vec3 position; attribute vec2 uv;
uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
uniform float uVelocity; varying vec2 vUv;
#define PI 3.14159265
void main() {
  vUv = uv; vec3 p = position;
  p.y += sin(uv.x * PI) * uVelocity * 0.08;   // plane-space: mesh scale applies after
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const fragment = /* glsl */ `
precision highp float;
uniform sampler2D tMap; uniform vec2 uPlane; uniform vec2 uImage;
uniform float uHover; uniform float uVelocity; varying vec2 vUv;
vec2 getCoverUV(vec2 uv, vec2 s, vec2 i) {
  vec2 r = vec2(min((s.x/s.y)/(i.x/i.y), 1.), min((s.y/s.x)/(i.y/i.x), 1.));
  return uv * r + (1. - r) * .5;
}
void main() {
  vec2 uv = getCoverUV(vUv, uPlane, uImage);
  uv = (uv - .5) / (1. + .06 * uHover) + .5;                 // hover zoom
  float a = abs(uVelocity) * .012 + uHover * .004;
  vec3 c = vec3(texture2D(tMap, uv + vec2(0., a)).r, texture2D(tMap, uv).g, texture2D(tMap, uv - vec2(0., a)).b);
  gl_FragColor = vec4(c, 1.);
}`;

type Item = { el: HTMLImageElement; mesh: Mesh; program: Program; texture: Texture;
  docTop: number; left: number; w: number; h: number; visible: boolean };

export class DomGL {
  renderer: Renderer; gl: Renderer['gl']; camera: Camera; scene = new Transform();
  items: Item[] = []; geometry: Plane; W = innerWidth; H = innerHeight;
  io: IntersectionObserver; ro: ResizeObserver; velocity = 0; private tick!: (t: number, dt: number) => void;
  private uploadQueue: (() => void)[] = [];

  constructor(private lenis: Lenis | null, canvasParent = document.body) {
    this.renderer = new Renderer({ dpr: Math.min(devicePixelRatio, 2), alpha: true, antialias: false, webgl: 2 });
    this.gl = this.renderer.gl;
    Object.assign(this.gl.canvas.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '1' });
    canvasParent.appendChild(this.gl.canvas);
    this.camera = new Camera(this.gl, { near: 1, far: 2000 });
    this.camera.position.z = 600;
    this.geometry = new Plane(this.gl, { widthSegments: 24, heightSegments: 24 });

    this.io = new IntersectionObserver((entries) => entries.forEach((e) => {
      const it = this.items.find((i) => i.el === e.target); if (it) it.visible = e.isIntersecting;
    }), { rootMargin: '25% 0px' });
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(document.body);

    this.gl.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.items.forEach((i) => (i.el.style.opacity = '1')); });

    this.resize();
    this.tick = (_t, dtMs) => this.update(dtMs / 1000);
    gsap.ticker.add(this.tick); // registered AFTER lenis' raf → reads this frame's scroll
  }

  get scroll() { return this.lenis ? this.lenis.animatedScroll : scrollY; }

  add(el: HTMLImageElement) {
    const texture = new Texture(this.gl, { generateMipmaps: false, minFilter: this.gl.LINEAR });
    const program = new Program(this.gl, { vertex, fragment, uniforms: {
      tMap: { value: texture }, uPlane: { value: new Vec2() }, uImage: { value: new Vec2(1, 1) },
      uHover: { value: 0 }, uVelocity: { value: 0 } } });
    const mesh = new Mesh(this.gl, { geometry: this.geometry, program });
    mesh.setParent(this.scene);
    const item: Item = { el, mesh, program, texture, docTop: 0, left: 0, w: 0, h: 0, visible: false };
    this.items.push(item); this.measure(item); this.io.observe(el);

    const load = async () => {
      await el.decode().catch(() => {});
      this.uploadQueue.push(() => {           // max one upload per frame
        texture.image = el; program.uniforms.uImage.value.set(el.naturalWidth, el.naturalHeight);
        el.style.opacity = '0';
      });
    };
    el.complete ? load() : el.addEventListener('load', load, { once: true });

    el.addEventListener('pointerenter', () => gsap.to(program.uniforms.uHover, { value: 1, duration: 0.8, ease: 'expo.out', overwrite: true }));
    el.addEventListener('pointerleave', () => gsap.to(program.uniforms.uHover, { value: 0, duration: 0.8, ease: 'expo.out', overwrite: true }));
    return item;
  }

  measure(i: Item) {                         // the ONLY place layout is read
    const r = i.el.getBoundingClientRect();
    i.docTop = r.top + this.scroll; i.left = r.left; i.w = r.width; i.h = r.height;
    i.mesh.scale.set(i.w, i.h, 1);
    i.program.uniforms.uPlane.value.set(i.w, i.h);
  }

  resize() {
    this.W = innerWidth; this.H = innerHeight;
    this.renderer.setSize(this.W, this.H);
    // fov so that 1 world unit == 1 CSS px at z = 0
    const fov = 2 * Math.atan(this.H / 2 / this.camera.position.z) * (180 / Math.PI);
    this.camera.perspective({ fov, aspect: this.W / this.H });
    this.items.forEach((i) => this.measure(i));   // batched reads, then writes happen in update()
  }

  update(dt: number) {
    this.uploadQueue.shift()?.();
    const v = this.lenis ? gsap.utils.clamp(-40, 40, this.lenis.velocity) / 40 : 0;
    this.velocity += (v - this.velocity) * (1 - Math.exp(-8 * Math.min(dt, 0.05)));
    let any = false;
    const s = this.scroll;
    for (const i of this.items) {
      i.mesh.visible = i.visible;
      if (!i.visible) continue;
      any = true;
      i.mesh.position.x = i.left + i.w / 2 - this.W / 2;
      i.mesh.position.y = -(i.docTop - s + i.h / 2 - this.H / 2);
      i.program.uniforms.uVelocity.value = this.velocity;
    }
    if (any || this.uploadQueue.length) this.renderer.render({ scene: this.scene, camera: this.camera });
  }

  destroy() {
    gsap.ticker.remove(this.tick); this.io.disconnect(); this.ro.disconnect();
    for (const i of this.items) { this.gl.deleteTexture(i.texture.texture); i.program.remove(); i.el.style.opacity = '1'; }
    this.geometry.remove();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl.canvas.remove(); this.items = [];
  }
}
