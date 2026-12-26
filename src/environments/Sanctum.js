// Chapter 6. Through the golden door (Bangaru Vakili), past Kulasekhara's threshold, to the sanctum.
import * as THREE from 'three';
import { M, sweep, rect, ratha, panel, scaleProf, PROF } from '../core/geo.js';
import { YP, floors, box, colliders } from '../core/layout.js';
import { pillar, pilaster, kudu, kuduFine, standingLamp, hangingBell, deepa } from './Architecture.js';
import { T } from './TempleComplex.js';
import { buildDeity } from './Deity.js';
import { polishedFloor } from '../effects/Water.js';
import { shaft } from '../effects/LightRays.js';

export async function buildSanctum(ctx) {
  const { B, group, fire, smoke } = ctx, Y = YP, F = Y + 0.38, X = T.blockX, z0 = T.door, z1 = -573, H = 5.2, cz = (z0 + z1) / 2, D = z0 - z1;
  const shell = (w, d, x, z) => { B.add("ashlar", sweep(rect(w, d), [...scaleProf(PROF.plinth, 0.35, 1.4), [0, 1.45], [0, H]], { uv: 0.35, cap: false }), M(x, Y, z)); };
  // outer shell with plinth mouldings, carved panels and eave
  for (const s of [-1, 1]) { shell(1.2, D, s * (X - 0.6), cz); B.add('carved', panel(D - 1, 3.2, 2), M(s * (X + 0.04), Y + 3.15, cz, (s * Math.PI) / 2)); for (let i = 0; i <= 12; i++) B.inst('carved', pilaster(), M(s * (X + 0.06), Y + 1.42, z0 - 0.6 - ((D - 1.2) * i) / 12, (s * Math.PI) / 2, [1.7, 3.75, 1.6])); box(s * X, s * (X - 2.4), z1, z0); }
  shell(X * 2, 1.2, 0, z1 + 0.6); box(-X, X, z1 - 0.2, z1 + 1.2); B.add('carved', panel(X * 2 - 1, 3.2, 2), M(0, Y + 3.15, z1 - 0.04, Math.PI));
  B.box('ashlar', X * 2 + 0.6, 0.55, D + 0.4, 0, Y + H, cz); B.add('gold', sweep(ratha(X * 2 + 0.6, D + 0.4, 0.001), scaleProf(PROF.kapota, 0.8, 0.9, 0), { uv: 0.6, cap: false }), M(0, Y + H - 0.1, cz));
  for (const s of [-1, 1]) for (let i = 0; i < 20; i++) B.inst('gold', kudu(), M(s * (X + 0.95), Y + H + 0.02, z0 - 1.2 - i * 1.83, (s * Math.PI) / 2, 0.62, -0.2)); for (let i = 0; i < 9; i++) B.inst('gold', kudu(), M(-6 + i * 1.5, Y + H + 0.02, z0 + 0.95, 0, 0.62, -0.2));

  // interior surfaces: floor, ceiling, walls
  const iw = 4.2; B.add('inFloor', new THREE.PlaneGeometry(iw * 2 + 0.2, D - 0.2), M(0, F, cz, 0, 1, -Math.PI / 2)); B.add('inStone', new THREE.PlaneGeometry(iw * 2 + 0.2, D), M(0, Y + 4.95, cz, 0, 1, Math.PI / 2));
  if (ctx.q.reflect && !ctx.q.lite) { const f = polishedFloor(iw * 2, D - 0.3, 0, F + 0.006, cz, ctx.q, ctx.assets.tex.bake('paving'), { gloss: 1, inside: true, range: 3 }); group.add(f); ctx.waters.push(f); }
  floors.unshift({ x0: -iw, x1: iw, z0: z1, z1: z0 + 0.8, y: F });
  for (const s of [-1, 1]) { B.add('inStone', new THREE.PlaneGeometry(D, 1.2), M(s * iw, F + 0.6, cz, (-s * Math.PI) / 2)); B.add('inCarved', panel(D, 3.4, 2, 34), M(s * iw, F + 2.9, cz, (-s * Math.PI) / 2)); }
  // cross walls with doorways. gold: which surfaces are plated
  const cross = (z, ow, oh, gold, thick = 1) => {
    const w = X - 1.2 - ow / 2 + 0.6;
    for (const s of [-1, 1]) {
      const cx = s * (ow / 2 + w / 2); B.box('inStone', w, 4.7, thick, cx, F, z);
      for (const f of [1, -1]) { B.add(gold && f > 0 ? 'inGold' : 'inCarved', panel(w, 4.4, gold && f > 0 ? 4 : 2), M(cx, F + 2.25, z + f * (thick / 2 + 0.012), f > 0 ? 0 : Math.PI)); }
      B.box(gold ? 'inGold' : 'inCarved', 0.3, oh, thick + 0.24, s * (ow / 2 + 0.13), F, z); B.box(gold ? 'inGoldPlain' : 'inCarved', 0.14, oh, thick + 0.4, s * (ow / 2 + 0.33), F, z); box(s * ow / 2, s * (X), z - thick / 2, z + thick / 2);
    }
    B.box('inStone', ow + 0.3, 4.6 - oh, thick, 0, F + oh, z); for (const f of [1, -1]) B.add(gold && f > 0 ? 'inGold' : 'inCarved', panel(ow + 0.5, 4.5 - oh, 1, 6), M(0, F + (4.5 + oh) / 2 + 0.05, z + f * (thick / 2 + 0.06), f > 0 ? 0 : Math.PI)); B.box(gold ? 'inGold' : 'inCarved', ow + 0.9, 0.3, thick + 0.3, 0, F + oh, z); B.add(gold ? 'inGoldPlain' : 'inCarved', kuduFine().clone(), M(0, F + oh + 0.3, z + thick / 2 + 0.1, 0, [1.5, 0.85, 1.2]));
    // mango-leaf and marigold string over the lintel
    const c = [0xd98a12, 0x2f5a1c, 0xd98a12, 0xb0321c]; for (let i = 0; i <= 26; i++) { const u = i / 26; B.inst('inPetal', bud, M((u - 0.5) * ow, F + oh - 0.06 - 0.1 * Math.sin(((u * 4) % 1) * Math.PI), z + thick / 2 + 0.2, 0, 0.045), c[i % 4]); }
  };
  const bud = new THREE.IcosahedronGeometry(1, ctx.q.lite ? 0 : 1); ctx.assets.plain('inPetal', { roughness: 0.8 }, [0.12, 0.3]);
  // the golden door is also seen from the daylit hall outside
  cross(z0 - 0.5, 2.5, 3.5, true); for (const s of [-1, 1]) { const w = X - 1.55; B.add('goldCarved', panel(w, 4.5, 4), M(s * (1.55 + w / 2), Y + 2.7, z0 + 0.035)); B.box('goldCarved', 0.42, 3.55, 0.3, s * 1.44, F, z0 + 0.05); B.add('goldCarved', panel(1.15, 3.35, 3, 2), M(s * 1.17, F + 1.7, z0 - 0.62, (-s * Math.PI) / 2 + s * 0.12)); }
  B.add('goldCarved', panel(3.3, 1.0, 1, 7), M(0, F + 4.1, z0 + 0.1)); B.box('goldCarved', 3.5, 0.3, 0.36, 0, F + 3.5, z0 + 0.08); B.add('gold', kuduFine(true).clone(), M(0, F + 3.75, z0 + 0.15, 0, [1.7, 0.95, 1.4]));
  cross(-548, 2.5, 3.4, false); cross(-558.6, 2.3, 3.3, true);
  B.box('inGoldPlain', 2.3, 0.09, 0.6, 0, F, -558.3); // Kulasekhara padi, the gilded threshold
  // pillars of the inner halls
  for (const z of [-539.6, -543.2, -551.2, -554.8]) for (const s of [-1, 1]) { B.inst('inCarved', pillar(), M(s * 2.75, F, z, 0, [1, 1.1, 1])); colliders.push({ x: s * 2.75, z, r: 0.4 }); }
  for (const z of [-539.6, -543.2, -551.2, -554.8]) B.box('inStone', 8.4, 0.38, 0.5, 0, F + 4.25, z);
  // lamps
  for (const [x, z, s, l] of [[1.75, -541.4, 1, 1.0], [-1.75, -541.4, 1, 1.0], [1.7, -553, 1, 1.0], [-1.7, -553, 1, 1.0], [-1.55, -561.6, 1.05, 0.85], [1.55, -561.6, 1.05, 0.85], [-1.75, -564.6, 0.9, 0.8], [1.75, -564.6, 0.9, 0.8]]) { standingLamp(B, fire, x, F, z, s, 'inBrass', l, true); colliders.push({ x, z, r: 0.35 }); }
  const chain = (x, y, z, L, light) => { B.box('inBrass', 0.012, L, 0.012, x, y, z); B.inst('inBrass', deepa(), M(x, y - 0.1, z, 0, 1.9)); for (let i = 0; i < 4; i++) fire.add(x + Math.cos(i * 1.57) * 0.15, y + 0.1, z + Math.sin(i * 1.57) * 0.15, 0.036, i ? 0 : light, true); };
  chain(-1.25, F + 2.55, -563.4, 2, 0.7); chain(1.25, F + 2.55, -563.4, 2, 0.7); chain(0, F + 3.4, -546, 1.1, 0.6);
  hangingBell(B, -1.9, F + 4.3, -550, 0.8, 'inBrass'); hangingBell(B, 1.9, F + 4.3, -550, 0.8, 'inBrass');
  for (const s of [-1, 1]) smoke.push({ x: s * 1.15, y: F + 0.35, z: -562.6, h: 2.8, w: 0.42, n: 9 });
  for (const s of [-1, 1]) { B.add('inBrass', new THREE.CylinderGeometry(0.1, 0.07, 0.14, 16), M(s * 1.15, F + 0.22, -562.6)); B.add('inBrass', new THREE.CylinderGeometry(0.03, 0.1, 0.16, 16), M(s * 1.15, F + 0.08, -562.6)); }
  // vertical flower strings either side of the arch
  const cols = [0xf1e8cf, 0xf1e8cf, 0xd98a12, 0xf1e8cf, 0x9c1426, 0x2f5a1c]; for (const s of [-1, 1]) for (let k = 0; k < 5; k++) for (let i = 0; i < 46 - k * 5; i++) B.inst('inPetal', bud, M(s * (1.28 + k * 0.14), F + 3.75 - i * 0.052, T.sanctum - 2.0, i, 0.03), cols[(i + k) % 6]);
  B.add('inCarved', panel(8.4, 4.5, 3, 8), M(0, F + 2.25, T.sanctum - 2.55), 0x6a5a4c); // rear wall, left in shadow

  const deity = await buildDeity(ctx); deity.position.set(0, F + 0.46, T.sanctum - 1.2); deity.scale.setScalar(1.12); group.add(deity); box(-1.4, 1.4, T.sanctum - 2.5, T.sanctum + 0.2);
  B.box('inGold', 2.5, 0.16, 1.7, 0, F - 0.05, T.sanctum - 1.1); B.add('inBrass', new THREE.CylinderGeometry(0.02, 0.02, 2.2, 10), M(0, F + 0.7, T.sanctum + 0.75, 0, 1, 0, Math.PI / 2)); for (const s of [-1, 1]) B.box('inBrass', 0.06, 0.7, 0.06, s * 1.1, F, T.sanctum + 0.75); box(-1.2, 1.2, T.sanctum + 0.6, T.sanctum + 0.9);
  group.add(shaft([-0.9, Y + 4.9, -562.4], [0, F + 0.9, T.sanctum - 1], 0.1, 0.95, 0xffa850, 0.03), shaft([1.0, Y + 4.9, -562.2], [0, F + 1.2, T.sanctum - 1], 0.1, 0.9, 0xffb868, 0.026), shaft([1.3, Y + 4.7, -533.5], [0.2, F, -541], 0.7, 1.3, 0xffc890, 0.035));
  // key and fill: warm, from lamp height in front of the figure
  const key = new THREE.SpotLight(0xffc48a, 0, 14, 0.42, 0.75, 1.5); key.position.set(-1.35, F + 3.9, -561.2); key.target.position.set(0, F + 1.95, T.sanctum - 1.2); const fill = new THREE.SpotLight(0xffa860, 0, 12, 0.5, 0.9, 1.6); fill.position.set(1.7, F + 1.7, -561.4); fill.target.position.set(0, F + 1.75, T.sanctum - 1.2);
  ctx.rootLights = ctx.q.lite ? [key, key.target] : [key, key.target, fill, fill.target]; ctx.keyLights = ctx.q.lite ? [[key, 19]] : [[key, 13], [fill, 4.5]]; ctx.deity = deity;
}
