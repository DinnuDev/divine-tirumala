// Forest: branching trees with leaf cards near the path, sculpted crowns beyond it, swapped per cell.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, noise2, smooth } from '../core/noise.js';
import { terrainH, clearD, pathX, colliders } from '../core/layout.js';
import { detail } from '../core/geo.js';
import { patch, reachOf, G } from '../core/shared.js';

const V = THREE.Vector3;
const WIND = `
  uniform float uTime, uWind;
  vec3 windAt(vec3 p, vec3 w, float k) {
    float g = sin(uTime * 0.55 + w.x * 0.045 + w.z * 0.06) * 0.6 + sin(uTime * 1.27 + w.x * 0.11) * 0.4;
    float f = sin(uTime * 2.6 + p.x * 1.9 + p.y * 1.3 + w.z) * 0.35;
    return vec3(g + f, f * 0.35, g * 0.45 + f) * k * uWind;
  }`;
const windVert = (s, amp) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + WIND)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 w0 = vec3(0.0);
    #ifdef USE_INSTANCING
      w0 = instanceMatrix[3].xyz;
    #endif
      transformed += windAt(position, w0, ${amp}); }`);
};
export function leafMaterial(map, sway = '0.012 * position.y') {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.62, envMapIntensity: 0.55 });
  return patch(m, 'leaf' + sway, (s) => {
    windVert(s, sway);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunCol;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;')
      // light passing through the leaves when looking toward the sun
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uSunCol * (0.10 + 1.5 * pow(max(dot(normalize(vAir), uSunDir), 0.0), 3.0)) * vec3(1.0, 1.05, 0.45);\n#include <opaque_fragment>');
  });
}

function branchTube(a, b, r0, r1, sides = 6) {
  const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), sides, 1, true), d = b.clone().sub(a);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r0 * 4)), uv.getY(i) * a.distanceTo(b) * 0.35);
  return g;
}
function makeTree(q, seed, { h, trunk, spread, levels = 3, kids = 4, card, cards = q.leaf, r = 0.3, flat = 0.75, lean = 0.06 }) {
  const R = rng(seed), wood = [], leaves = [], c = new V(0, h * 0.72, 0);
  const cardAt = (p, s) => {
    for (let i = 0; i < cards; i++) {
      const g = new THREE.PlaneGeometry(s, s);
      g.rotateX(-0.5 - R() * 1.1); g.rotateY(R() * 6.283); g.rotateZ((R() - 0.5) * 0.8);
      g.translate(p.x + (R() - 0.5) * s * 0.7, p.y + (R() - 0.35) * s * 0.55, p.z + (R() - 0.5) * s * 0.7);
      const q = g.attributes.position, n = g.attributes.normal;
      for (let k = 0; k < 4; k++) { const v = new V(q.getX(k) - c.x, (q.getY(k) - c.y) * 1.3 + h * 0.10, q.getZ(k) - c.z).normalize(); n.setXYZ(k, v.x, v.y, v.z); }
      leaves.push(g);
    }
  };
  const grow = (p, d, len, rad, lv) => {
    const mid = p.clone().addScaledVector(d, len * 0.5).add(new V((R() - 0.5) * len * 0.12, 0, (R() - 0.5) * len * 0.12));
    const e = p.clone().addScaledVector(d, len).add(new V((R() - 0.5) * len * 0.15, 0, (R() - 0.5) * len * 0.15));
    const sd = Math.round((lv === levels ? 9 : lv > 1 ? 6 : 4) * detail.k);
    wood.push(branchTube(p, mid, rad, rad * 0.82, sd), branchTube(mid, e, rad * 0.82, rad * 0.62, sd));
    if (lv <= 1) { cardAt(e, card * (0.8 + R() * 0.5)); if (R() > 0.45) cardAt(mid, card * 0.8); return; }
    const k = kids + (R() > 0.5 ? 1 : 0), a0 = R() * 6.283;
    for (let i = 0; i < k; i++) {
      const a = a0 + (i / k) * 6.283 + (R() - 0.5) * 0.7, t = spread * (0.7 + R() * 0.6);
      const nd = d.clone().multiplyScalar(1 - t * 0.55).add(new V(Math.cos(a) * t, (R() - 0.1) * 0.25, Math.sin(a) * t)).normalize(); nd.y *= flat + 0.25; nd.normalize();
      grow(R() > 0.6 ? mid.clone().lerp(e, 0.5) : e, nd, len * (0.62 + R() * 0.2), rad * 0.52, lv - 1);
    }
    if (lv === 2) cardAt(e, card);
  };
  // root flare
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + R(); wood.push(branchTube(new V(Math.cos(a) * r * 2, -0.4, Math.sin(a) * r * 2), new V(Math.cos(a) * r * 0.4, r * 3, Math.sin(a) * r * 0.4), r * 0.5, r * 0.3, 5)); }
  grow(new V(0, -0.5, 0), new V((R() - 0.5) * lean, 1, (R() - 0.5) * lean).normalize(), trunk, r, levels);
  return { wood: mergeGeometries(wood), leaf: mergeGeometries(leaves) };
}
function makePalm(seed) {
  const R = rng(seed), wood = [], leaves = []; let p = new V(0, -0.4, 0); const H = 10 + R() * 2, lean = 0.9 + R();
  for (let i = 0; i < 9; i++) { const t = (i + 1) / 9, q = new V(lean * t * t, H * t, lean * 0.4 * t); wood.push(branchTube(p, q, 0.2 - 0.09 * (i / 9) + (i === 0 ? 0.08 : 0), 0.2 - 0.09 * t, 8)); p = q; }
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4, up = 0.9 - (i / 19) * 1.35, L = 3.6 + R() * 0.7, g = new THREE.PlaneGeometry(1.25, L, 2, 7), q = g.attributes.position;
    for (let k = 0; k < q.count; k++) {
      const t = q.getY(k) / L + 0.5, x = q.getX(k), an = up - t * 1.45; // droop
      const s = t * L, y = Math.sin(up) * s - 0.16 * s * s * (1 - up * 0.2) * 0.75, out = s * Math.cos(up * 0.6) * (1 - 0.12 * t);
      q.setXYZ(k, x, y - Math.abs(x) * 0.35, out);
    }
    g.computeVertexNormals(); const nn = g.attributes.normal; for (let k = 0; k < nn.count; k++) nn.setXYZ(k, nn.getX(k) * 0.4, Math.abs(nn.getY(k)) + 0.4, nn.getZ(k) * 0.4);
    g.rotateY(a); g.translate(p.x, p.y, p.z); leaves.push(g);
  }
  for (let i = 0; i < 6; i++) { const g = new THREE.SphereGeometry(0.15, 6, 5); g.translate(p.x + Math.cos(i) * 0.28, p.y - 0.3, p.z + Math.sin(i) * 0.28); wood.push(g); }
  return { wood: mergeGeometries(wood), leaf: mergeGeometries(leaves) };
}
function makeShrub(seed) {
  const R = rng(seed), l = [];
  for (let i = 0; i < 13; i++) {
    const g = new THREE.PlaneGeometry(1.1, 1.1), a = R() * 6.283, r = R() * 0.7; g.rotateX(-0.3 - R() * 0.9); g.rotateY(R() * 6.283); g.translate(Math.cos(a) * r, 0.35 + R() * 0.55, Math.sin(a) * r);
    const q = g.attributes.position, n = g.attributes.normal; for (let k = 0; k < 4; k++) { const v = new V(q.getX(k), q.getY(k) + 0.2, q.getZ(k)).normalize(); n.setXYZ(k, v.x, v.y, v.z); } l.push(g);
  }
  return { leaf: mergeGeometries(l) };
}
function makeCrown(seed, det = 1) { // distant tree
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + noise2(x * 1.9 + seed, z * 1.9 + y * 2.3) * 0.75;
    y = y < 0 ? y * 0.45 : y; p.setXYZ(i, x * k, y * k * 0.86 + 0.15, z * k);
  }
  const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = new V(p.getX(i), p.getY(i) + 0.25, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute('uv'); return g;
}

export function buildVegetation(assets, q) {
  const group = new THREE.Group(); group.name = 'forest';
  const T = assets.tex, bark = T.bake('bark');
  const woodMat = patch(new THREE.MeshStandardMaterial({ map: bark.map, normalMap: bark.normalMap, roughnessMap: bark.orm, aoMap: bark.orm, aoMapIntensity: 0.45, roughness: 1, normalScale: new THREE.Vector2(1.5, 1.5) }), 'wood', (s) => windVert(s, '0.012 * max(position.y - 2.0, 0.0)'));
  const lm = { broad: leafMaterial(T.foliage('broad')), small: leafMaterial(T.foliage('small')), flame: leafMaterial(T.foliage('flame')), champa: leafMaterial(T.foliage('champa')), frond: leafMaterial(T.frond(), '0.016 * position.y') };
  const species = [
    { ...makeTree(q, 3, { h: 10, trunk: 3.6, spread: 0.85, card: 2.3, kids: 4, r: 0.36 }), m: lm.broad, w: 0.30, s: [0.8, 1.35] },
    { ...makeTree(q, 11, { h: 12, trunk: 5.2, spread: 0.62, card: 1.9, kids: 4, r: 0.27 }), m: lm.small, w: 0.30, s: [0.75, 1.25] },
    { ...makeTree(q, 29, { h: 9, trunk: 2.7, spread: 1.0, card: 2.2, kids: 4, r: 0.4, flat: 0.5 }), m: lm.small, w: 0.15, s: [0.8, 1.3] },
    { ...makeTree(q, 41, { h: 8, trunk: 2.8, spread: 0.95, card: 1.9, kids: 3, r: 0.25, flat: 0.55 }), m: lm.flame, w: 0.06, s: [0.75, 1.1] },
    { ...makeTree(q, 53, { h: 6, trunk: 2.1, spread: 0.85, card: 1.7, kids: 3, r: 0.17 }), m: lm.champa, w: 0.07, s: [0.75, 1.15] },
    { ...makePalm(7), m: lm.frond, w: 0.12, s: [0.8, 1.2], low: true },
  ];
  const crownMat = patch(new THREE.MeshStandardMaterial({ roughness: 0.92, envMapIntensity: 0.5 }), 'crown', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCw;').replace('#include <project_vertex>', '#include <project_vertex>\nvCw = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCw;')
      .replace('#include <map_fragment>', 'float lf = vnoise(vCw * 1.5) * 0.55 + vnoise(vCw * 3.9) * 0.45; diffuseColor.rgb *= 0.30 + 1.35 * smoothstep(0.22, 0.82, lf);')
      .replace('#include <normal_fragment_maps>', '\n#ifndef LITE\n vec3 jt = vec3(vnoise(vCw * 1.9), vnoise(vCw * 1.9 + 9.0), vnoise(vCw * 1.9 + 21.0)) - 0.5; normal = normalize(normal + (viewMatrix * vec4(jt, 0.0)).xyz * 1.5);\n#endif\n');
  });
  const cd = q.geo > 1.3 ? 2 : 1, crowns = [makeCrown(1, cd), makeCrown(7.7, cd)], crowns0 = [makeCrown(1, q.geo > 1.3 ? 1 : 0), makeCrown(7.7, q.geo > 1.3 ? 1 : 0)];

  const reach = q.reach, cells = new Map(), R = rng(2024);
  const cellOf = (x, z, CELL = 64) => { const k = CELL + ':' + Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let c = cells.get(k); if (!c) cells.set(k, (c = { size: CELL, x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, trees: [], near: false })); return c; };
  const slope = (x, z) => Math.hypot(terrainH(x + 1.5, z) - terrainH(x - 1.5, z), terrainH(x, z + 1.5) - terrainH(x, z - 1.5)) / 3;
  const cum = []; { let a = 0; for (const s of species) cum.push((a += s.w)); }
  // corridor: individually modelled trees
  const nNear = Math.round(5200 * q.trees);
  for (let i = 0; i < nNear; i++) {
    const z = 960 - R() * 1610, side = R() < 0.5 ? -1 : 1, off = 6 + R() ** 1.25 * 92, x = pathX(z) + side * off, d = clearD(x, z);
    if (d < 1.5 || (z > 455 && R() < 0.55) || slope(x, z) > 1.05) continue;
    if (noise2(x * 0.03, z * 0.03) < -0.28) continue;
    let r = R() * cum.at(-1), sp = cum.findIndex((c) => r <= c); if (species[sp].low && z < 330) sp = (R() * 3) | 0;
    const s = species[sp].s, k = s[0] + R() * (s[1] - s[0]);
    const c = cellOf(x, z, q.lite ? 64 : 32); c.near = true; c.trees.push([x, terrainH(x, z) - 0.15, z, k, R() * 6.283, sp, R()]);
    if (d < 12) colliders.push({ x, z, r: 0.42 * k });
  }
  // hills
  const nFar = Math.round(60000 * q.trees);
  for (let i = 0; i < nFar; i++) {
    const x = -900 + R() * 1650, z = 900 - R() * 1890; if (Math.abs(x - pathX(z)) < 98 && z > -650) continue; if (clearD(x, z) < 6) continue;
    if (noise2(x * 0.012, z * 0.012) < -0.38 || slope(x, z) > 1.35) continue;
    cellOf(x, z, q.lite ? 160 : 64).trees.push([x, terrainH(x, z) - 0.3, z, 0.8 + R() * 0.8, R() * 6.283, (R() * 3) | 0, R()]);
  }
  const m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), p = new V(), sc = new V(), up = new V(0, 1, 0), col = new THREE.Color();
  const list = [];
  for (const c of cells.values()) {
    if (!c.trees.length) continue;
    const pick = (c.trees.length + 1) % 2, near = c.near ? reach : 0, lo = new THREE.InstancedMesh(reachOf(crowns[pick], near), crownMat, c.trees.length);
    c.trees.forEach((t, i) => {
      const w = 3.1 * t[3] * (1 + 0.25 * t[6]); m4.compose(p.set(t[0], t[1] + (t[5] === 5 ? 7 : 3.1) * t[3], t[2]), qn.setFromAxisAngle(up, t[4]), sc.set(w, w * 0.95, w)); lo.setMatrixAt(i, m4);
      const h = t[5] === 3 ? 0.045 : 0.19 + t[6] * 0.10; col.setHSL(h, t[5] === 3 ? 0.72 : 0.42 + 0.12 * t[6], t[5] === 3 ? 0.25 : 0.095 + 0.075 * ((t[6] * 7) % 1)); lo.setColorAt(i, col);
    });
    lo.computeBoundingSphere(); lo.castShadow = false; lo.receiveShadow = true; group.add(lo);
    const far = new THREE.InstancedMesh(reachOf(crowns0[pick], near), crownMat, c.trees.length); far.instanceMatrix = lo.instanceMatrix; far.instanceColor = lo.instanceColor; far.boundingSphere = lo.boundingSphere; far.receiveShadow = true; group.add(far);
    const cell = { m: c.size * 0.72 + 3, x: c.x, z: c.z, y: terrainH(c.x, c.z), lo, far, hi: null };
    if (c.near) {
      cell.hi = new THREE.Group(); cell.hi.visible = false;
      species.forEach((sp, si) => {
        const ts = c.trees.filter((t) => t[5] === si); if (!ts.length) return;
        for (const [geo, mat] of [[sp.wood, woodMat], [sp.leaf, sp.m]]) {
          const im = new THREE.InstancedMesh(reachOf(geo, 0, reach), mat, ts.length);
          ts.forEach((t, i) => { m4.compose(p.set(t[0], t[1], t[2]), qn.setFromAxisAngle(up, t[4]), sc.setScalar(t[3])); im.setMatrixAt(i, m4); if (mat !== woodMat) { const b = 0.85 + t[6] * 0.55; col.setRGB(b, b * (0.95 + 0.1 * t[6]), b * 0.9); im.setColorAt(i, col); } });
          im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); cell.hi.add(im);
        }
      });
      group.add(cell.hi);
    }
    list.push(cell);
  }
  // undergrowth along the route
  const grassTex = T.grass(), gm = leafMaterial(grassTex, '0.09 * position.y * position.y'), sm = leafMaterial(T.foliage('small'), '0.03 * position.y');
  const tuft = mergeGeometries([0, 1.05, 2.1].map((a) => { const g = new THREE.PlaneGeometry(1, 0.62, 1, q.lite ? 1 : 3); g.translate(0, 0.29, 0); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getY(i) ** 2 * 0.45); } g.rotateY(a); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g; }));
  const shrub = makeShrub(4).leaf, under = [];
  const scatter = (geo, mat, count, minD, spread, s0, s1, dist, below = 1e9) => {
    const by = new Map();
    for (let i = 0; i < count; i++) {
      const glen = i % 9 === 0, z = glen ? -205 + R() * 40 : 900 - R() * 1330, x = glen ? -88 + R() * 50 : pathX(z) + (R() < 0.5 ? -1 : 1) * (3.4 + R() ** 1.7 * spread), d = clearD(x, z); if (z > below || d < minD || slope(x, z) > 1.3) continue;
      const k = Math.floor(z / 48); if (!by.has(k)) by.set(k, []); by.get(k).push([x, terrainH(x, z) - 0.04, z, s0 + R() * (s1 - s0), R() * 6.283, R()]);
    }
    for (const [k, a] of by) {
      const im = new THREE.InstancedMesh(reachOf(geo, 0, (dist * reach) / 105), mat, a.length);
      a.forEach((t, i) => { m4.compose(p.set(t[0], t[1], t[2]), qn.setFromAxisAngle(up, t[4]), sc.set(t[3], t[3] * (0.7 + t[5] * 0.6), t[3])); im.setMatrixAt(i, m4); const b = 0.7 + t[5] * 0.7; im.setColorAt(i, col.setRGB(b, b, b * 0.85)); });
      im.receiveShadow = true; im.computeBoundingSphere(); im.visible = false; group.add(im); under.push({ z: (k + 0.5) * 48, im, dist });
    }
  };
  scatter(tuft, gm, Math.round(42000 * q.grass), -1.6, 26, 0.5, 1.25, 75);
  if (!q.lite) { // ferns: a crown of arching fronds, modelled once and planted by the thousand
    const R2 = rng(88), parts = []; for (let i = 0; i < 11; i++) { const L = 0.75 + R2() * 0.4, g = new THREE.PlaneGeometry(0.30, L, 2, 6), a = g.attributes.position, up0 = 1.15 - (i % 3) * 0.28; for (let k = 0; k < a.count; k++) { const t = a.getY(k) / L + 0.5, x = a.getX(k), an = up0 - t * 1.25; a.setXYZ(k, x, Math.sin(an + t * 0.5) * t * L * 0.8, Math.cos(an) * t * L - Math.abs(x) * 0.2); } g.computeVertexNormals(); g.rotateY(i * 2.4 + R2() * 0.4); const m = g.attributes.normal; for (let k = 0; k < m.count; k++) { const v = new V(m.getX(k) * 0.4, 1, m.getZ(k) * 0.4).normalize(); m.setXYZ(k, v.x, v.y, v.z); } parts.push(g); }
    scatter(mergeGeometries(parts), leafMaterial(T.frond(), '0.05 * position.y'), Math.round(9000 * q.trees), 0.3, 34, 0.7, 1.6, 70, 300);
  }
  scatter(shrub, sm, Math.round(7000 * q.trees), 0.2, 40, 0.8, 2.1, 125);

  const seen = new V(1e9, 0, 0);
  group.userData.update = (cam) => {
    if (seen.distanceToSquared(cam) < 1) return; seen.copy(cam);
    for (const c of list) { const d = Math.hypot(c.x - cam.x, c.z - cam.z, cam.y - c.y - 4), away = d > reach * (q.lite ? 3.2 : 2.6) + c.m, gone = c.hi && d < reach * 0.64 - c.m; if (c.hi) c.hi.visible = d < reach + c.m; c.lo.visible = !gone && !away; c.far.visible = !gone && away; }
    for (const u of under) u.im.visible = Math.abs(u.z - cam.z) < (u.dist * reach) / 105 + 25 && Math.abs(cam.x) < 120;
  };
  return group;
}
export { G };
