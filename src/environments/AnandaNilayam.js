// The Ananda Nilayam: the gilded three-storeyed vimana above the sanctum. Two square storeys, then a
// circular neck and dome (vesara crown) with a single kalasam, as recorded for the real tower.
import * as THREE from 'three';
import { M, sweep, ratha, rect, lathe, spline } from '../core/geo.js';
import { YP } from '../core/layout.js';
import { storey, kuduFine, kalasam, MAT, pilaster, finial } from './Architecture.js';
import { T } from './TempleComplex.js';

export function buildVimana(ctx) {
  const { B, figs, assets, group } = ctx, z = T.sanctum, y0 = YP + 5.75, G = MAT.gold;
  if (assets.models.anandaNilayam) { assets.models.anandaNilayam.position.set(0, y0, z); group.add(assets.models.anandaNilayam); return; }
  B.push(M(0, 0, z));
  // base course on the roof: lotus petals and a frieze
  B.add('gold', sweep(ratha(11.2, 11.2, 0.3), [[0.25, 0], [0.25, 0.22], [0.05, 0.28], [0.12, 0.42], [0.25, 0.5], [0.12, 0.62], [0, 0.66]]), M(0, y0));
  petals(B, 11.2, 11.2, y0 + 0.06, 0.3);
  let y = y0 + 0.6;
  y = storey(B, y, 10.4, 10.4, 3.9, G, figs, { proj: 0.3, door: true, seed: 0 });
  B.add('gold', sweep(ratha(8.7, 8.7, 0.24), [[0.2, 0], [0.2, 0.14], [0, 0.2], [0, 0.4]]), M(0, y)); petals(B, 8.7, 8.7, y, 0.22);
  y = storey(B, y + 0.3, 8.1, 8.1, 3.2, G, figs, { proj: 0.24, seed: 1 });
  // third storey: circular neck with figures in arched niches
  const rn = 2.55; B.add('gold', lathe([[rn + 0.75, 0], [rn + 0.75, 0.16], [rn + 0.5, 0.22], [rn + 0.6, 0.36], [rn + 0.35, 0.46], [rn, 0.5]], 48), M(0, y));
  { const g = lathe([[rn, 0.45], [rn, 2.1]], 48), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 4, u.getY(i) * 0.5); g.userData.keepUV = true; B.add('goldCarved', g, M(0, y)); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, F = M(0, y, 0, a); if (i % 4 === 0) { B.inst('gold', figs.sama, F.clone().multiply(M(0, 0.5, rn + 0.32, 0, 0.8))); for (const s of [-1, 1]) B.inst('gold', pilaster(), F.clone().multiply(M(s * 0.52, 0.48, rn + 0.16, 0, [1.2, 1.7, 1.3]))); } else B.inst('gold', i % 2 ? figs.tribhanga : figs.dvara, F.clone().multiply(M(0, 0.5, rn + 0.18, 0, 0.72))); }
  // seated guardians at the four corners of the deck
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.inst('gold', figs.sama, M(a * 3.05, y + 0.05, b * 3.05, Math.atan2(a, b), 0.78));
  y += 2.0; // dome
  B.add('gold', lathe([[rn, 0], [rn + 0.9, 0.12], [rn + 1.05, 0.26], [rn + 0.95, 0.4], [rn + 0.6, 0.5]], 64), M(0, y));
  const dome = lathe(spline([[3.05, 0.45], [3.55, 0.85], [3.78, 1.5], [3.62, 2.3], [3.05, 3.15], [2.1, 3.85], [1.15, 4.25], [0.75, 4.4]], 64), 96, (a, yy) => 1 + 0.028 * Math.pow(Math.abs(Math.cos(a * 12)), 0.7) * THREE.MathUtils.smoothstep(yy, 0.4, 1.2));
  { const u = dome.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3, u.getY(i) * 0.75); dome.userData.keepUV = true; B.add('gold', dome, M(0, y)); }
  // garlanded bands over the dome, following its curve
  { const prof = [[3.66, 2.12, 60], [3.32, 2.78, 54], [2.72, 3.42, 46]], bd = new THREE.IcosahedronGeometry(0.055, 1); for (const [r, yy, n] of prof) { const g = new THREE.TorusGeometry(r * 1.012, 0.045, 7, 96); g.rotateX(Math.PI / 2); B.add('gold', g, M(0, y + yy)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; B.inst('gold', bd, M(Math.cos(a) * r * 1.02, y + yy - 0.13, Math.sin(a) * r * 1.02)); } }
    for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * Math.PI * 2, F = M(0, y, 0, a); for (const [r, yy, t, s] of [[3.78, 1.72, -0.05, 0.5], [3.52, 2.46, -0.45, 0.42], [3.05, 3.12, -0.8, 0.36]]) B.inst('gold', petalGeo(), F.clone().multiply(M(0, yy, r - 0.1, 0, [s, s * 0.95, s * 0.5], t))); } }
  const leaf = petalGeo();
  for (let ring = 0; ring < 3; ring++) { const n = [32, 28, 18][ring], r = [3.62, 2.35, 1.2][ring], yy = [0.52, 3.55, 4.15][ring]; for (let i = 0; i < n; i++) B.inst('gold', leaf, M(0, y + yy, 0, (i / n) * Math.PI * 2).multiply(M(0, 0, r, 0, [0.62 * (ring ? 0.8 : 1), 0.7, 0.6], [0.12, -0.85, -1.15][ring]))); }
  // mahanasikas: great horseshoe gables on the four faces, smaller ones on the diagonals
  for (let i = 0; i < 8; i++) { const big = i % 2 === 0, a = (i * Math.PI) / 4, F = M(0, y, 0, a), s = big ? 2.7 : 1.7; B.inst('gold', kuduFine(true), F.clone().multiply(M(0, big ? 0.35 : 0.5, 3.52, 0, [s, s * 1.02, 3.2], -0.06))); if (big) { B.inst('gold', figs.sama, F.clone().multiply(M(0, 0.75, 4.02, 0, 0.62))); for (const q of [-1, 1]) B.inst('gold', pilaster(), F.clone().multiply(M(q * 0.95, 0.3, 3.8, 0, [1.3, 1.0, 1.6]))); } B.inst('gold', finial(), F.clone().multiply(M(0, (big ? 0.35 : 0.5) + s * 1.12, 3.5, 0, big ? 0.8 : 0.55))); }
  B.add('gold', lathe([[0.75, 0], [1.0, 0.1], [1.05, 0.22], [0.8, 0.34], [0.5, 0.42], [0.62, 0.55], [0.4, 0.62], [0.001, 0.63]], 40), M(0, y + 4.35)); B.add('gold', kalasam().clone(), M(0, y + 4.9, 0, 0, 1.45));
  // Vimana Venkateswara: the image on the north face near the north-west corner, marked by a silver arch
  B.push(M(5.62, y0 + 0.95, -3.3, Math.PI / 2)); B.add('silver', sweep(rect(1.5, 0.5), [[0.06, 0], [0.06, 0.12], [0, 0.16], [0, 0.24]]), M(0, 0, 0.1)); for (const s of [-1, 1]) B.add('silver', pilaster().clone(), M(s * 0.62, 0.2, 0.2, 0, [1.4, 1.5, 1.5])); B.add('silver', kuduFine().clone(), M(0, 1.45, 0.12, 0, [1.7, 1.15, 1.4])); B.inst('gold', figs.sama, M(0, 0.24, 0.24, 0, 0.72)); B.pop();
  B.pop();
}
const petalGeo = (() => { let g; return () => { if (g) return g; g = new THREE.SphereGeometry(0.5, 10, 8); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, x = p.getX(i) * (1.05 - 0.62 * y * y), z = p.getZ(i) * 0.36 + 0.22 * y * y; p.setXYZ(i, x, y, z); } g.computeVertexNormals(); return g; }; })();
function petals(B, w, d, y, h) { for (let k = 0; k < 4; k++) { const L = k % 2 ? d : w, D = (k % 2 ? w : d) / 2, n = Math.round(L / 0.42); for (let i = 0; i < n; i++) { const p = -L / 2 + ((i + 0.5) * L) / n; B.inst('gold', petalGeo(), M(0, y, 0, (k * Math.PI) / 2).multiply(M(p, 0, D + 0.12 + (Math.abs(p) < L * 0.17 ? 0.28 : 0), 0, [0.4, h, 0.34], 0.2))); } } }
export { petalGeo };
