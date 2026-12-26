// Chapter 1. The plain below the hills: palms, an approach road, and the first sight of the scarp.
import * as THREE from 'three';
import { M, sweep, rect, lathe, spline } from '../core/geo.js';
import { pathStrip } from './Terrain.js';
import { stillWater, damp } from '../effects/Water.js';
import { terrainH, FLATS, HAMLET, box } from '../core/layout.js';
import { rng } from '../core/noise.js';
import { addLotus, addPad } from '../scene/GraceScenes.js';
import { mandapam, smallLamp, pillarPlain } from './Architecture.js';

export function buildFoothills(ctx) {
  const { B, group, fire, q } = ctx; ctx.assets.plain('clay', { roughness: 0.95, color: 0x9a5430 }); ctx.assets.plain('thatch', { roughness: 1, map: ctx.assets.tex.bake('bark').map });
  B.add('paving', pathStrip(980, 441, 3.4, 0.03));
  // roadside lamp pillars mark the approach
  for (let z = 860; z > 560; z -= 42) for (const s of [-1, 1]) {
    const y = terrainH(s * 5, z); B.add('granite', sweep(rect(0.5, 0.5), [[0.18, -0.3], [0.18, 0.25], [0, 0.3], [-0.04, 1.35], [0.12, 1.45], [0.12, 1.62]]), M(s * 5, y, z)); smallLamp(B, fire, s * 5, y + 1.62, z, 0.35);
  }
  // a wayside resting hall
  const y = terrainH(-11, 700); mandapam(B, { x0: -15, x1: -8, z0: 694, z1: 706, y: y - 0.1, h: 3.2, sp: 3.5, pil: pillarPlain(), crown: false, trim: 'granite' });
  // lotus pond by the road; its shape follows a hollow
  const pond = stillWater(new THREE.CircleGeometry(24, 48), 0, q, { deep: 0x18301f, ripple: 0.7, range: 90, depth: 1.8, bed: ctx.assets.tex.bake('soil').map });
  pond.position.set(38, terrainH(38, 760) + 0.35, 760); group.add(pond); ctx.waters.push(pond); damp(38, pond.position.y, 760, 20.5);
  const R = rng(31), py = pond.position.y; for (let i = 0; i < 190; i++) { const a = R() * 6.283, r = 7 + Math.sqrt(R()) * 14, x = 38 + Math.cos(a) * r, z = 760 + Math.sin(a) * r; if (terrainH(x, z) > py - 0.05 || (x < 40 && z > 752 && Math.hypot(x - 34, z - 758) < 5)) continue; addPad(B, 'paint', x, py + 0.02 + R() * 0.02, z, 0.8 + R() * 1.1, R() * 6); if (i % 4 === 0) addLotus(B, 'paint', x + 0.3, py + 0.12 + R() * 0.2, z, 1 + R() * 0.7, 0.5 + R() * 0.5, i % 8 ? 0xe58aa4 : 0xf4e6e2); }
  // the potters' hamlet: two mud houses under thatch, a wheel, and pots set out to dry
  const h = HAMLET, pot = lathe(spline([[0.001, 0], [0.13, 0.01], [0.24, 0.13], [0.25, 0.24], [0.13, 0.37], [0.1, 0.42], [0.15, 0.46], [0.14, 0.47], [0.09, 0.42]], 20), 18);
  for (const [dx, dz, w, d, ry] of [[-3.6, -4.2, 4.6, 3.6, 0.25], [-6.2, 3.2, 3.8, 3.2, 1.2]]) {
    B.push(M(h.x + dx, h.y, h.z + dz, ry)); B.add('plaster', sweep(rect(w, d), [[0.35, -0.3], [0.35, 0.28], [0, 0.3], [-0.05, 2.0]]), M(), 0xb09a82); B.add('plaster', sweep(rect(w, d), [[0.36, 0.0], [0.365, 0.12]], { cap: false }), M(), 0xf0e6d2); B.box('dark', 0.95, 1.6, 0.1, 0.4, 0.3, d / 2 - 0.02); for (const s of [-1, 1]) B.box('paint', 0.1, 1.7, 0.16, 0.4 + s * 0.52, 0.28, d / 2 + 0.02);
    for (let k = 0; k < 7; k++) { const u = k / 7, v = (k + 1.25) / 7; B.add('thatch', sweep(rect(w, d), [[0.75 - u * 2.35, 1.86 + u * 1.9], [0.78 - u * 2.35, 1.93 + u * 1.9], [0.75 - v * 2.35, 1.95 + v * 1.9]].filter((q) => q[0] > -d / 2 + 0.03), { uv: 0.5 }), M(), [0xe0c89a, 0xf0d8a8, 0xd0b888][k % 3]); } B.pop(); box(h.x + dx - w / 2 - 0.3, h.x + dx + w / 2 + 0.3, h.z + dz - d / 2 - 0.3, h.z + dz + d / 2 + 0.3);
  }
  B.add('granite', sweep(rect(1.3, 0.8), [[0.1, -0.1], [0.1, 0.1], [0, 0.14], [0, 0.62], [0.07, 0.66], [0.07, 0.74]]), M(h.x + 1.4, h.y, h.z - 2.1)); B.add('plaster', sweep(rect(1.2, 0.22), [[0, 0.74], [0, 1.5], [0.08, 1.54], [0.08, 1.62], [-0.05, 1.8]]), M(h.x + 1.4, h.y, h.z - 2.44), 0xe9ddc6); // household altar
  B.add('granite', new THREE.CylinderGeometry(0.62, 0.62, 0.12, 30), M(h.x + 4.2, h.y + 0.2, h.z - 1.2)); B.add('clay', pot.clone(), M(h.x + 4.2, h.y + 0.26, h.z - 1.2)); for (let i = 0; i < 34; i++) { const s = 0.6 + R() * 0.7; B.inst('clay', pot, M(h.x - 1.2 + (i % 7) * 0.62 + R() * 0.2, h.y + 0.0, h.z + 3.6 + ((i / 7) | 0) * 0.6 + R() * 0.2, R() * 6, s), i % 5 ? 0xffffff : 0x9a8a80); }
}
export { FLATS };
