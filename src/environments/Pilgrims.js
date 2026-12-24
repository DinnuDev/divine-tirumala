// Pilgrims walking the route: a few sculpted figures in cotton and silk, instanced, seen mostly from behind.
import * as THREE from 'three';
import { sculpt, figure, smin, cap } from '../core/sdf.js';
import { pathX, groundH } from '../core/layout.js';
import { rng } from '../core/noise.js';
import { patch } from '../core/shared.js';

export async function buildPilgrims(ctx) {
  const { group, q } = ctx, R = rng(818);
  const man = figure({ arms: [[-1, [-0.3, 1.16, -0.02], [-0.28, 0.92, 0.08]], [1, [0.3, 1.16, 0.02], [0.27, 0.93, 0.12]]], legs: [[-1, [-0.09, 0.5, 0.08], [-0.09, 0.06, 0.04]], [1, [0.09, 0.5, -0.02], [0.09, 0.08, -0.12]]], skirt: true });
  const nam = figure({ arms: [[-1, [-0.27, 1.18, 0.12], [-0.03, 1.24, 0.26]], [1, [0.27, 1.18, 0.12], [0.03, 1.24, 0.26]]], legs: [[-1, [-0.09, 0.5, 0.02], [-0.09, 0.06, 0]], [1, [0.09, 0.5, 0.02], [0.09, 0.06, 0]]], skirt: true, bust: 0.7 });
  const woman = (x, y, z) => { let d = nam(x, y, z); d = smin(d, cap(x, y, z, [0.03, 1.74, -0.1], [0.02, 1.62, -0.13], 0.055, 0.05), 0.02); return smin(d, cap(x, y, z, [0.02, 1.55, -0.1], [0.03, 1.02, -0.15], 0.03, 0.02), 0.02); };
  // vertex colour: r = cloth, g = skin, b = hair (decoded in the shader)
  const cloth = (sari) => (x, y, z) => { const hair = y > 1.66 && z < 0.06 + (y - 1.7) * 0.5 ? 1 : sari && y > 1.0 && Math.abs(x) < 0.06 && z < -0.105 ? 1 : 0; const c = y < 0.98 && y > 0.1 ? 1 : sari ? (y > 1.02 && y < 1.47 && (y > 1.22 || x + (y - 1.2) * 0.7 > 0.0) && Math.abs(x) < 0.25 ? 1 : 0) : Math.abs(x - 0.16 + (1.45 - y) * 0.1) < 0.055 && y > 0.98 && y < 1.5 ? 1 : 0; return hair ? [0, 0, 1] : c ? [1, 0, 0] : [0, 1, 0]; };
  const st = 0.036 / q.sdf, lo = [-0.45, 0, -0.34], hi = [0.45, 1.85, 0.42], geos = [await sculpt('pil-m', man, lo, hi, st, cloth(false)), await sculpt('pil-w', woman, lo, hi, st, cloth(true))];
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.85 }), 'pilgrim', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMat; attribute vec2 aPh; varying vec3 vMat; varying vec3 vOb; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vMat = aMat; vOb = position; float ph = uTime * 5.2 * aPh.y + aPh.x; float mv_ = step(0.01, aPh.y);
        float sw = sin(ph) * sign(position.x) * mv_; transformed.z += sw * 0.17 * smoothstep(0.95, 0.05, position.y); transformed.z -= sw * 0.10 * smoothstep(0.18, 0.3, abs(position.x)) * smoothstep(0.8, 1.0, position.y); transformed.y += abs(cos(ph)) * 0.025 * mv_; transformed.x += sin(ph) * 0.012 * mv_;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMat, vOb;')
      .replace('#include <color_fragment>', `vec3 cl = vec3(0.8);\n#if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)\n cl = vColor.rgb;\n#endif
        float fold = 0.87 + 0.13 * sin(atan(vOb.z, vOb.x) * 17.0 + vOb.y * 5.0); vec3 hem = mix(cl, vec3(0.62, 0.36, 0.08), smoothstep(0.17, 0.15, vOb.y)); diffuseColor.rgb = vMat.x * hem * fold + vMat.y * vec3(0.235, 0.115, 0.06) + vMat.z * vec3(0.012, 0.010, 0.009);`);
  });
  const N = Math.round(56 * (0.4 + 0.6 * q.particles)), walkers = [], cols = [[0xf3ead6, 0xefe2c0, 0xe9b34a, 0xf3ead6, 0xd98324], [0x8e1220, 0xd06f12, 0x1f5a3c, 0x7a1a55, 0xc49210, 0x174a72]];
  for (let i = 0; i < N; i++) walkers.push({ g: i % 2, z: 520 - R() * 960, off: (R() - 0.5) * 4.6, v: 0.55 + R() * 0.45, ph: R() * 6 });
  // people standing in prayer before the towers, tank and golden door
  for (const [x, z, ry, n] of [[-3, -462, Math.PI, 6], [6, -470, Math.PI, 5], [53, -448, Math.PI / 2, 4], [-9, 492, 0.0, 3], [-3.4, -521, Math.PI, 2], [70, -492, Math.PI, 3]]) for (let i = 0; i < n; i++) walkers.push({ g: (i + 1) % 2, x: x + (R() - 0.5) * 6, z: z + (R() - 0.5) * 5, ry: ry + (R() - 0.5) * 0.5, v: 0, ph: 0, s: 1 });
  const disc = new THREE.CircleGeometry(0.42, 18).rotateX(-Math.PI / 2).translate(0.06, 0.035, 0.04), blobMat = new THREE.MeshBasicMaterial({ map: ctx.assets.tex.soft(), color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), qn = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), sets = geos.map((g, gi) => {
    const w = walkers.filter((k) => k.g === gi), g2 = g.clone(); g2.setAttribute('aMat', g2.attributes.color); g2.deleteAttribute('color'); g2.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array(w.flatMap((k) => [k.ph, k.v])), 2));
    const im = new THREE.InstancedMesh(g2, mat, w.length); im.receiveShadow = true; im.frustumCulled = false; w.forEach((k, i) => { k.h = (gi ? 0.86 : 0.94) + R() * 0.07; im.setColorAt(i, c.set(cols[gi][i % cols[gi].length])); }); group.add(im); const blob = new THREE.InstancedMesh(disc, blobMat, w.length); blob.frustumCulled = false; blob.renderOrder = 1; group.add(blob); return { im, w, blob };
  });
  const place = (dt, cam) => { for (const { im, w, blob } of sets) { w.forEach((k, i) => {
    if (k.v) { k.z -= k.v * dt; if (k.z < -440) k.z = 524; const x = pathX(k.z) + k.off, dx = pathX(k.z - 1) - pathX(k.z); if (Math.abs(k.z - cam.z) < 170 || !k.set) { p.set(x, groundH(x, k.z), k.z); k.set = 1; qn.setFromAxisAngle(up, Math.PI - Math.atan2(dx, 1)); m4.compose(p, qn, s.setScalar(Math.hypot(x - cam.x, k.z - cam.z) < 2.3 ? 0.0001 : k.h)); im.setMatrixAt(i, m4); blob.setMatrixAt(i, m4); } }
    else { const hide = Math.hypot(k.x - cam.x, k.z - cam.z) < 2.6; if (k.set && k.hid === hide) return; k.set = 1; k.hid = hide; p.set(k.x, groundH(k.x, k.z), k.z); qn.setFromAxisAngle(up, k.ry); m4.compose(p, qn, s.setScalar(hide ? 0.0001 : k.h)); im.setMatrixAt(i, m4); blob.setMatrixAt(i, m4); }
  }); im.instanceMatrix.needsUpdate = blob.instanceMatrix.needsUpdate = true; } };
  ctx.updates.push(place);
}
