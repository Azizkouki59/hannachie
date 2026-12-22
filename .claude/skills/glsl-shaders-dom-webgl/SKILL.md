---
name: glsl-shaders-dom-webgl
description: GLSL shader engineering and DOM-to-WebGL image planes (OGL or Three.js). Use when writing vertex/fragment shaders, image hover distortions, scroll-velocity bends, RGB shift / chromatic aberration, noise (simplex, curl, fbm), fresnel rims, cover-fit UVs, mouse-trail fluid distortion, or when syncing HTML images to WebGL planes with DPR clamping, culling and GPU memory disposal.
---

# GLSL Shaders & DOM ⇄ WebGL

Copy-paste math lives in `references/glsl-snippets.glsl`. The OGL plane-sync engine is in `references/dom-gl-sync.ts`. Load those instead of re-deriving.

## 1. Architecture: one canvas, many planes

- **One** fixed fullscreen canvas (`position: fixed; inset: 0; pointer-events: none; z-index: 1`) for every image effect on the page. Each DOM `<img data-gl>` gets a plane mesh. The HTML image stays in flow (layout, SEO, a11y, fallback) with `opacity: 0` *after* its texture has uploaded.
- **Camera that maps 1 unit = 1 CSS px:** perspective camera at `z`, with `fov = 2 · atan((H/2) / z) · 180/π`. Then plane `scale = (rect.width, rect.height)` and `position = (rect.left + w/2 − W/2, −(rect.top + h/2 − H/2))`. Or use an orthographic camera with `left = −W/2 … right = W/2`. Perspective is required if planes bend in z.
- **Rect caching:** `getBoundingClientRect` only on init, resize (a ResizeObserver on `document.body`) and font load. Store `docTop = rect.top + scroll`. Per frame `y = docTop − scroll` (scroll from Lenis, same tick).
- **DPR clamp:** `renderer.dpr = Math.min(devicePixelRatio, 2)`. On low-end GPUs (`navigator.hardwareConcurrency ≤ 4` or a measured frame time > 20 ms over 60 frames) drop to 1.5, then 1. Fill rate grows with DPR²: DPR 3 costs 2.25× the pixels of DPR 2 for invisible gain.
- **Culling:** an IntersectionObserver with `rootMargin: '25% 0px'` toggles `mesh.visible`. Skip uniform updates for invisible meshes. If no plane is visible and no transition is running, **skip `renderer.render` entirely**.
- **Geometry:** a plane with 1×1 segments is enough for pure fragment effects; use 32×32 only when the vertex shader bends. 10 planes × 32² = 10 k vertices: trivial.

## 2. Texture discipline

- Decode off the main thread: `const bmp = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none' })` (then set `texture.flipY = false`), or `img.decode()` before upload.
- Use the image's current `currentSrc` (the responsive srcset choice) so GL matches the DOM resolution.
- Mipmaps need power-of-two in WebGL1. In WebGL2 (OGL `webgl: 2`) any size can be mipmapped. Use `LINEAR_MIPMAP_LINEAR` for minified images, or plain `LINEAR` with no mipmaps when shown about 1:1 (saves 33% VRAM).
- VRAM ≈ `w · h · 4 · (mip ? 1.33 : 1)` bytes. Budget ≤ 150 MB on mobile: twenty 2048² textures with mips is already about 420 MB. Prefer 1280–1600 px textures.
- Upload one texture per frame (a queue), never 20 in a single frame, which causes a 100 ms hitch.

## 3. Shader craft rules

- **Cover fit** (CSS `object-fit: cover` in GLSL): `getCoverUV(uv, uPlaneSize, uImageSize)`. Never stretch.
- **Precision:** `precision highp float;` in fragment shaders that use noise (mediump bands on mobile Mali GPUs). Use mediump only for flat color work.
- **Branching:** prefer `mix`/`step`/`smoothstep` over `if` on per-pixel values. Uniform-based `if` is fine.
- **Time:** wrap `uTime` with `mod(uTime, 1000.0)`. Large float times lose precision, which causes jittery noise after about an hour.
- **Hover progress** is a uniform tweened by GSAP (`gsap.to(u.uHover, { value: 1, duration: 0.8, ease: 'expo.out' })`). Never step it in the shader.
- **Color:** sample textures in sRGB and output sRGB. If you use a Three.js `ShaderMaterial` with `ColorManagement`, set `texture.colorSpace = SRGBColorSpace` and include `#include <colorspace_fragment>`. Mismatches give washed-out images.
- **Alpha / premultiply:** canvas `alpha: true, premultipliedAlpha: true` → output `gl_FragColor = vec4(color * a, a)`.

## 4. Canonical effects (recipes in the references file)

| Effect | Key math | Uniforms |
|---|---|---|
| Scroll bend | `pos.y += sin(uv.x·π) · uVelocity · k` (or a z-bend for perspective curl) | `uVelocity` |
| Hover liquid ripple | `uv += normalize(d) · sin(len·f − t) · a · (1−smoothstep(0, r, len)) · uHover` | `uMouse, uHover` |
| RGB shift | sample R/G/B with offsets `±dir · amount`, amount ∝ `abs(uVelocity) + uHover` | `uVelocity` |
| Noise dissolve reveal | `step(noise(uv·s), uProgress)` with a smoothstep edge plus an emissive edge color | `uProgress` |
| Fresnel rim (3D) | `pow(1 − saturate(dot(N, V)), p)` | — |
| Mouse fluid trail | ping-pong FBO: advect the previous frame + splat a gaussian at the mouse, ∝ velocity; distort UV by `texture(trail).rg` | `tTrail, uMouse, uMouseVel` |
| Curl flow (particles) | `curlNoise(p)`: a divergence-free field, so particles never clump | `uTime` |

## 5. Lifecycle & disposal (no GPU leaks across routes)

On plane removal or route leave: `geometry.remove()` / `program.remove()` / `gl.deleteTexture(texture.texture)` (OGL), or `geometry.dispose()`, `material.dispose()`, `texture.dispose()`, `renderTarget.dispose()` (Three). Disconnect observers and remove ticker callbacks. On full teardown: `gl.getExtension('WEBGL_lose_context')?.loseContext()` and remove the canvas.

Handle `webglcontextlost`: call `preventDefault()`, stop the loop, show the DOM images (`opacity: 1`). On `webglcontextrestored`, re-upload. Verify with `renderer.info.memory` (Three) or by counting your live textures: the count must return to baseline after navigating back and forth 10 times.

## 6. Fallbacks
- No WebGL / context creation fails → DOM images keep `opacity: 1`. Nothing else changes.
- `prefers-reduced-motion` → freeze `uTime`, force `uVelocity = 0`, keep hover as a simple crossfade.
- Low-power: `powerPreference: 'high-performance'` only for hero 3D. Image FX should use the default (it saves battery on dual-GPU laptops).

## 7. Curtains.js variant (when the DOM should own the planes)

Curtains.js does the DOM→plane mapping itself (each `Plane` reads its element's rect). It trades control for speed of setup. It is lightly maintained, so pick OGL (section 1) for new long-lived work and Curtains for quick image-FX pages.

- **Init without its own scroll listener:** `new Curtains({ container: 'canvas', pixelRatio: Math.min(1.5, devicePixelRatio), watchScroll: false, antialias: false })`. Then in the single Lenis/GSAP tick: `curtains.updateScrollValues(0, lenis.scroll)`. Two scroll sources (Curtains + Lenis) = one frame of drift.
- **Planes:** `new Plane(curtains, el, { vertexShader, fragmentShader, widthSegments: 1, heightSegments: 1, uniforms: { time: { name: 'uTime', type: '1f', value: 0 }, velocity: { name: 'uVelocity', type: '1f', value: 0 } } })`. Child `<img data-sampler="uTexture">` becomes the texture. Use 20×20 segments only for vertex bends.
- **Per-frame:** `plane.onRender(() => { plane.uniforms.velocity.value = smoothedVel; })`. Only cheap uniform writes in here.
- **Layout changes** (fonts, accordions, images loading): `curtains.resize()` once, or `plane.updatePosition()` for one plane. Never per frame.
- **Idle GPU:** `curtains.disableDrawing()` when nothing moves and `curtains.needRender()` on the next change. This brings an idle page to ~0 GPU.
- **Teardown:** `plane.remove()` per plane, then `curtains.dispose()` on route leave.
- **Fallback:** `curtains.onError(() => document.body.classList.add('no-webgl'))` → CSS keeps the DOM images visible.
