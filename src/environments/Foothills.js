// Chapter 1. The plain below the hills: palms, an approach road, and the first sight of the scarp.
import * as THREE from 'three';
import { M, sweep, rect } from '../core/geo.js';
import { pathStrip } from './Terrain.js';
import { stillWater } from '../effects/Water.js';
import { terrainH, FLATS } from '../core/layout.js';
import { mandapam, smallLamp, pillarPlain } from './Architecture.js';

export function buildFoothills(ctx) {
  const { B, group, fire, q } = ctx;
  B.add('paving', pathStrip(980, 441, 3.4, 0.03));
  // roadside lamp pillars mark the approach
  for (let z = 860; z > 560; z -= 42) for (const s of [-1, 1]) {
    const y = terrainH(s * 5, z); B.add('granite', sweep(rect(0.5, 0.5), [[0.18, -0.3], [0.18, 0.25], [0, 0.3], [-0.04, 1.35], [0.12, 1.45], [0.12, 1.62]]), M(s * 5, y, z)); smallLamp(B, fire, s * 5, y + 1.62, z, 0.35);
  }
  // a wayside resting hall
  const y = terrainH(-11, 700); mandapam(B, { x0: -15, x1: -8, z0: 694, z1: 706, y: y - 0.1, h: 3.2, sp: 3.5, pil: pillarPlain(), crown: false, trim: 'granite' });
  // lotus pond by the road; its shape follows a hollow
  const pond = stillWater(new THREE.CircleGeometry(24, 48), 0, q, { deep: 0x18301f, ripple: 0.7, range: 90 });
  pond.position.set(38, terrainH(38, 760) + 0.35, 760); group.add(pond); ctx.waters.push(pond);
}
export { FLATS };
