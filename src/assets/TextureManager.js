// Bakes tiling PBR texture sets on the GPU, and draws foliage sprites on canvas.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import src from '../shaders/materials.glsl?raw';
import { rng } from '../core/noise.js';

const IDS = { granite: 0, ashlar: 1, plaster: 2, gold: 3, rock: 4, soil: 5, paving: 6, bark: 7, silk: 8, carved: 9, goldCarved: 10, litter: 11 };
const RELIEF = { granite: 1.1, ashlar: 2, plaster: 0.8, gold: 1.4, rock: 3, soil: 2.2, paving: 1.6, bark: 2.6, silk: 0.8, carved: 5, goldCarved: 4.2, litter: 2.4 };
const BIG = new Set(['carved', 'goldCarved', 'rock']);

const NORMAL = `precision highp float; in vec2 vUv; out vec4 outColor; uniform sampler2D tH; uniform float uTexel, uRelief;
  void main() { float a = texture(tH, vUv).r, b = texture(tH, vUv + vec2(uTexel, 0.0)).r, c = texture(tH, vUv + vec2(0.0, uTexel)).r; outColor = vec4(normalize(vec3((a - b) * uRelief, (a - c) * uRelief, uTexel * 100.0)) * 0.5 + 0.5, clamp(a, 0.0, 1.0)); }`;
// Light mode has no normal maps, so the shape of the surface is painted into its colour: light from the
// upper left on the slopes, and shade wherever the surroundings stand higher.
const SHADE = `precision highp float; in vec2 vUv; out vec4 outColor; uniform sampler2D tH, tC; uniform float uTexel, uRelief, uPlain;
  void main() { float h = texture(tH, vUv).r, e = uTexel; float dx = texture(tH, vUv + vec2(e, 0.0)).r - texture(tH, vUv - vec2(e, 0.0)).r, dy = texture(tH, vUv + vec2(0.0, e)).r - texture(tH, vUv - vec2(0.0, e)).r;
    vec3 n = normalize(vec3(-dx * uRelief, -dy * uRelief, e * 200.0)); float s = dot(n, normalize(vec3(-0.42, 0.62, 0.62))) / 0.62, o = 0.0;
    for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236, r = (0.004 + 0.011 * fract(float(i) * 0.382)); o += max(texture(tH, vUv + vec2(cos(a), sin(a)) * r).r - h, 0.0); }
    float k = clamp(mix(1.0, s, 0.72), 0.25, 1.55) * (1.0 - clamp(o / 12.0 * 1.5, 0.0, 0.62)); outColor = vec4(mix(texture(tC, vUv).rgb, vec3(0.84), uPlain) * k, 1.0); }`;
const raw = (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader, uniforms, depthTest: false, depthWrite: false });

export class TextureManager {
  constructor(renderer, q) {
    this.r = renderer; this.q = q; this.sets = {}; this.targets = [];
    this.aniso = Math.min(q.aniso ?? 8, renderer.capabilities.getMaxAnisotropy());
    this.quad = new FullScreenQuad(); this.mats = {};
    this.shade = raw(SHADE, { tH: { value: null }, tC: { value: null }, uTexel: { value: 0 }, uRelief: { value: 1 }, uPlain: { value: 0 } });
    this.normals = raw(NORMAL, { tH: { value: null }, uTexel: { value: 0 }, uRelief: { value: 1 } });
  }
  names() { return Object.keys(IDS).filter((n) => n !== 'litter' || !this.q.lite); }
  material(name) { return (this.mats[name] ??= raw(`#define MAT ${IDS[name]}\n` + src, { uMode: { value: 0 } })); }
  // compile all bakers side by side, so that loading does not wait for them one after another
  async prepare() {
    const s = new THREE.Scene(), g = new THREE.PlaneGeometry(2, 2); for (const n of this.names()) s.add(new THREE.Mesh(g, this.material(n))); s.add(new THREE.Mesh(g, this.q.lite ? this.shade : this.normals));
    s.traverse((o) => (o.frustumCulled = false)); try { await Promise.race([this.r.compileAsync(s, new THREE.Camera()), new Promise((ok) => setTimeout(ok, 30000))]); } catch { /* they compile on first use instead */ } g.dispose();
  }
  target(size, o = {}) {
    return new THREE.WebGLRenderTarget(size, size, { colorSpace: THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: this.aniso, depthBuffer: false, ...o });
  }
  bake(name) {
    if (this.sets[name]) return this.sets[name];
    const size = BIG.has(name) ? this.q.texBig : this.q.tex, m = this.material(name), prev = this.r.getRenderTarget(), tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping;
    const draw = (rt, mat) => { this.quad.material = mat; this.r.setRenderTarget(rt); this.quad.render(this.r); return rt; }, keep = (rt) => { this.targets.push(rt); return rt.texture; }, set = { map: null, normalMap: null, orm: null };
    const high = () => { const h = this.target(size, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, anisotropy: 1 }); m.uniforms.uMode.value = 1; return draw(h, m); }, SRGB = { colorSpace: THREE.SRGBColorSpace };
    if (this.q.lite) {
      const h = high(), c = this.target(size, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, anisotropy: 1 }), u = this.shade.uniforms; m.uniforms.uMode.value = 0; draw(c, m);
      u.tH.value = h.texture; u.tC.value = c.texture; u.uTexel.value = 1 / size; u.uRelief.value = RELIEF[name] * 0.16; u.uPlain.value = 0; set.map = keep(draw(this.target(size, SRGB), this.shade));
      if (name === 'carved') { u.uPlain.value = 1; set.shade = keep(draw(this.target(size, SRGB), this.shade)); } // relief alone, for plastered and silvered carving
      h.dispose(); c.dispose();
    } else {
      m.uniforms.uMode.value = 0; set.map = keep(draw(this.target(size, SRGB), m)); m.uniforms.uMode.value = 2; set.orm = keep(draw(this.target(size), m));
      const h = high(), u = this.normals.uniforms; u.tH.value = h.texture; u.uTexel.value = 1 / size; u.uRelief.value = RELIEF[name] * 0.12; set.normalMap = keep(draw(this.target(size), this.normals)); h.dispose();
    }
    this.r.setRenderTarget(prev); this.r.toneMapping = tm; return (this.sets[name] = set);
  }
  canvas(w, h, draw, { srgb = true, mip = true, up = this.q.leafUp ?? 1 } = {}) {
    const c = document.createElement('canvas'); c.width = w * up; c.height = h * up;
    const g = c.getContext('2d'); g.scale(up, up); draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.aniso; t.generateMipmaps = mip;
    return t;
  }
  leaf(g, x, y, len, wid, a, col, vein) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 0);
    g.bezierCurveTo(len * 0.25, -wid, len * 0.7, -wid * 0.8, len, 0);
    g.bezierCurveTo(len * 0.7, wid * 0.8, len * 0.25, wid, 0, 0); g.fill();
    // the shaded half of the blade, then midrib and side veins
    g.fillStyle = 'rgba(8,14,2,.17)'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.25, wid, len * 0.7, wid * 0.8, len, 0); g.lineTo(0, 0); g.fill();
    if ((this.q.leafUp ?? 1) > 1 && len > 20) { g.strokeStyle = vein; g.globalAlpha = 0.4; g.lineWidth = 0.7; g.beginPath(); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const x0 = len * i * 0.15; g.moveTo(x0, 0); g.lineTo(x0 + len * 0.13, s * wid * 0.62 * Math.sin((i / 6.4) * 3.0)); } g.stroke(); g.globalAlpha = 1; }
    g.strokeStyle = vein; g.lineWidth = Math.max(1, len * 0.03); g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.95, 0); g.stroke();
    g.restore();
  }
  foliage(kind) {
    const key = 'fol_' + kind;
    if (this.sets[key]) return this.sets[key];
    const pal = {
      broad: { h: [78, 104], s: [34, 52], l: [15, 33], n: 150, len: [44, 74], w: 0.34 },
      small: { h: [70, 95], s: [36, 52], l: [18, 38], n: 260, len: [24, 42], w: 0.36 },
      flame: { h: [76, 100], s: [34, 48], l: [17, 32], n: 170, len: [26, 44], w: 0.36, fl: ['#c8401d', '#dd5a24', '#b32d17', '#e8812f'] },
      champa: { h: [80, 105], s: [32, 48], l: [16, 32], n: 130, len: [46, 76], w: 0.32, fl: ['#f3e3b6', '#e9c566', '#f8f0d8', '#efb949'] },
    }[kind];
    const R = rng(kind.length * 97 + kind.charCodeAt(0));
    const mix = (a) => a[0] + (a[1] - a[0]) * R();
    return (this.sets[key] = this.canvas(512, 512, (g, w) => {
      g.strokeStyle = '#3a2c1e'; g.lineWidth = 5;
      const tw = [];
      for (let i = 0; i < 9; i++) {
        const a = R() * 6.283, r = 90 + R() * 110; g.beginPath(); g.moveTo(w / 2, w / 2);
        const x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r; g.quadraticCurveTo(w / 2 + Math.cos(a + 0.4) * r * 0.5, w / 2 + Math.sin(a + 0.4) * r * 0.5, x, y); g.stroke(); tw.push([x, y, a]);
      }
      for (let i = 0; i < pal.n; i++) {
        const t = i / pal.n, a = R() * 6.283, r = Math.sqrt(R()) * 178, len = mix(pal.len);
        const x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r;
        const l = mix(pal.l) * (0.6 + 0.6 * t);
        this.leaf(g, x, y, len, len * pal.w, a + (R() - 0.5) * 2.2, `hsl(${mix(pal.h)},${mix(pal.s)}%,${l}%)`, `hsl(75,30%,${l + 9}%)`);
      }
      if (pal.fl) for (let i = 0; i < 42; i++) {
        const a = R() * 6.283, r = Math.sqrt(R()) * 185, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r, s = 8 + R() * 9;
        g.fillStyle = pal.fl[(R() * 4) | 0];
        for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.257) * s * 0.7, y + Math.sin(k * 1.257) * s * 0.7, s * 0.75, s * 0.45, k * 1.257, 0, 7); g.fill(); }
        g.fillStyle = '#f0c75a'; g.beginPath(); g.arc(x, y, s * 0.25, 0, 7); g.fill();
      }
    }));
  }
  frond() {
    return (this.sets.frond ??= this.canvas(256, 1024, (g, w, h) => {
      const R = rng(5);
      for (let i = 0; i < 95; i++) for (const s of [-1, 1]) {
        const y = h * (0.99 - i * 0.0102), t = i / 95, len = (w * 0.5) * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)) ** 0.7;
        const l = 17 + R() * 17;
        this.leaf(g, w / 2, y, Math.max(len, 10), 6.4, s > 0 ? -0.62 - R() * 0.12 : Math.PI + 0.62 + R() * 0.12, `hsl(${68 + R() * 22},42%,${l}%)`, `hsl(66,38%,${l + 10}%)`);
      }
      g.strokeStyle = '#8d8a45'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 14); g.stroke();
    }));
  }
  grass() {
    return (this.sets.grass ??= this.canvas(256, 256, (g, w, h) => {
      const R = rng(8);
      for (let i = 0; i < 90; i++) {
        const x = w * (0.12 + R() * 0.76), H = h * (0.4 + R() * 0.55), b = (R() - 0.5) * 90, dry = R() > 0.72;
        g.fillStyle = dry ? `hsl(${42 + R() * 14},42%,${30 + R() * 18}%)` : `hsl(${70 + R() * 30},44%,${16 + R() * 20}%)`;
        g.beginPath(); g.moveTo(x - 4, h); g.quadraticCurveTo(x + b * 0.2, h - H * 0.6, x + b, h - H); g.quadraticCurveTo(x + b * 0.3 + 4, h - H * 0.5, x + 5, h); g.fill();
      }
    }));
  }
  soft() { // radial falloff used by smoke, dust and flame glow
    return (this.sets.soft ??= this.canvas(128, 128, (g, w) => {
      const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, w);
    }));
  }
  dispose() { this.targets.forEach((t) => t.dispose()); }
}
