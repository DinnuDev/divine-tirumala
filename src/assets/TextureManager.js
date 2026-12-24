// Bakes tiling PBR texture sets on the GPU, and draws foliage sprites on canvas.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import src from '../shaders/materials.glsl?raw';
import { rng } from '../core/noise.js';

const IDS = { granite: 0, ashlar: 1, plaster: 2, gold: 3, rock: 4, soil: 5, paving: 6, bark: 7, silk: 8, carved: 9, goldCarved: 10 };
const RELIEF = { granite: 1.1, ashlar: 2, plaster: 0.8, gold: 1.4, rock: 3, soil: 2.2, paving: 1.6, bark: 2.6, silk: 0.8, carved: 5, goldCarved: 4.2 };
const BIG = new Set(['carved', 'goldCarved', 'rock']);

export class TextureManager {
  constructor(renderer, q) {
    this.r = renderer; this.q = q; this.sets = {}; this.targets = [];
    this.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: 'in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: src,
      uniforms: { uMat: { value: 0 }, uMode: { value: 0 }, uTexel: { value: 0 }, uRelief: { value: 1 } },
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.mat);
  }
  names() { return Object.keys(IDS); }
  bake(name) {
    if (this.sets[name]) return this.sets[name];
    const size = BIG.has(name) ? this.q.texBig : this.q.tex;
    const u = this.mat.uniforms, out = [];
    const prev = this.r.getRenderTarget(), tm = this.r.toneMapping;
    this.r.toneMapping = THREE.NoToneMapping;
    for (let mode = 0; mode < (this.q.lite ? 1 : 3); mode++) {
      const rt = new THREE.WebGLRenderTarget(size, size, {
        colorSpace: mode === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace,
        generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
        wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: this.aniso, depthBuffer: false,
      });
      u.uMat.value = IDS[name]; u.uMode.value = mode; u.uTexel.value = 1 / 1024; u.uRelief.value = RELIEF[name] * 0.12;
      this.r.setRenderTarget(rt);
      this.quad.render(this.r);
      this.targets.push(rt); out.push(rt.texture);
    }
    this.r.setRenderTarget(prev); this.r.toneMapping = tm;
    return (this.sets[name] = { map: out[0], normalMap: out[1] ?? null, orm: out[2] ?? null });
  }
  canvas(w, h, draw, { srgb = true, mip = true } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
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
