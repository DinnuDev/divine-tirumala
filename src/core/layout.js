// The single source of truth for where things are.
// World units are metres. -z is the direction of the pilgrimage. +z at the temple is east,
// because the real temple faces east; the tank (Swami Pushkarini) therefore lies to its north, +x.
// Distances between places are heavily compressed; the temple itself is close to real scale.
import { fbm, noise2, ridged, smooth, lerp, clamp } from './noise.js';

export const YP = 110; // height of the temple plateau
export const STEPS = { z0: 440, z1: 200, y0: 2, y1: 82, flights: 5, run: 40, landing: 10, width: 6.4 };

export const HILLS = [
  { id: 'seshadri', name: 'Seshadri', x: -230, z: 350, r: 125, y: 182 },
  { id: 'neeladri', name: 'Neeladri', x: -430, z: 235, r: 130, y: 214 },
  { id: 'garudadri', name: 'Garudadri', x: -560, z: 40, r: 140, y: 246 },
  { id: 'anjanadri', name: 'Anjanadri', x: -430, z: -160, r: 135, y: 262 },
  { id: 'vrishabhadri', name: 'Vrishabhadri', x: -245, z: -90, r: 105, y: 205 },
  { id: 'narayanadri', name: 'Narayanadri', x: -235, z: -370, r: 125, y: 246 },
  { id: 'venkatadri', name: 'Venkatadri', x: -50, z: -790, r: 150, y: 282 },
];
const OUTER = [
  [265, 330, 120, 178], [480, 270, 150, 214], [-660, 330, 150, 190], [240, 50, 120, 184], [470, 20, 170, 238],
  [270, -330, 120, 196], [310, -640, 140, 216], [150, -800, 120, 196], [-330, -640, 150, 214], [540, -330, 190, 250],
  [-800, 40, 210, 280], [-760, -420, 230, 300], [-450, -950, 250, 300], [260, -1100, 260, 310], [820, -120, 260, 290], [800, -760, 280, 320],
];

export function pathX(z) {
  if (z > 440 || z < -395) return 0;
  if (z > 200) return 13 * Math.sin(((440 - z) / 240) * Math.PI * 2) * smooth(440, 400, z) * smooth(200, 235, z);
  return 20 * Math.sin((200 - z) * 0.0245) * smooth(200, 140, z) * smooth(-395, -320, z);
}
export function pathY(z) {
  const S = STEPS;
  if (z >= S.z0) return S.y0;
  if (z >= S.z1) {
    const d = S.z0 - z, seg = S.run + S.landing;
    const i = Math.min(Math.floor(d / seg), S.flights - 1);
    const rise = (S.y1 - S.y0) / S.flights;
    return S.y0 + i * rise + clamp((d - i * seg) / S.run) * rise;
  }
  return lerp(S.y1, YP, smooth(200, -60, z));
}

// Places levelled into the terrain. rect: half extents, or r for round. b = blend width.
export const FLATS = [
  { x: 0, z: 500, hx: 60, hz: 60, y: 2, b: 60 }, // Alipiri forecourt
  { x: 36, z: -535, hx: 88, hz: 125, y: YP, b: 55 }, // temple, tank and Varaha Swamy shrine
  { x: -72, z: -185, r: 17, y: YP - 5, b: 26 }, // Akasa Ganga
  { x: 74, z: -285, r: 20, y: YP - 4, b: 26 }, // Papavinasanam
];
// The overlook platform sits beside the path
export const OVERLOOK = { z: 62, r: 7 };
FLATS.push({ x: pathX(62) - 13, z: 62, r: 9, y: pathY(62), b: 9 });

// the potters' hamlet beside the approach road
export const HAMLET = { x: -46, z: 735, y: natural(-46, 735) };
FLATS.push({ x: HAMLET.x, z: HAMLET.z, r: 10, y: HAMLET.y + 0.12, b: 9 });

export const BRANCHES = [ // side paths: from the main path to a shrine
  { z: -185, x1: -58, y1: YP - 5 },
  { z: -285, x1: 60, y1: YP - 4 },
];

export const TANK = { x: 78, z: -456, w: 44, d: 52 };
const flatD = (f, x, z) => f.r
  ? Math.hypot(x - f.x, z - f.z) - f.r
  : Math.hypot(Math.max(Math.abs(x - f.x) - f.hx, 0), Math.max(Math.abs(z - f.z) - f.hz, 0));

export function natural(x, z) {
  const n1 = fbm(x * 0.0035, z * 0.0035, 4);
  const sc = z + n1 * 60 + 22 * Math.sin(x * 0.012);
  const rise = smooth(455, 235, sc);
  const rd = ridged(x * 0.0065, z * 0.0065, 5);
  let h = rise * (96 + 22 * n1);
  h += (1 - rise) * smooth(640, 455, z) * 14 * (n1 + 0.35);
  // deep valleys west and east of the pilgrim ridge
  h -= rise * 84 * Math.exp(-(((x + 285) / 110) ** 2) - ((z - 115) / 150) ** 2);
  h -= rise * 66 * Math.exp(-(((x - 340) / 90) ** 2) - ((z + 140) / 190) ** 2);
  h -= rise * 60 * Math.exp(-(((x + 330) / 110) ** 2) - ((z + 270) / 70) ** 2);
  let pk = 0;
  const wob = noise2(x * 0.013, z * 0.013) * 0.32 + noise2(x * 0.04, z * 0.04) * 0.07;
  const peak = (px, pz, r, top) => {
    const d = Math.hypot(x - px, z - pz) / (r * 1.2) + wob;
    if (d < 1.35) {
      const f = smooth(1.35, 0.0, d);
      pk = Math.max(pk, (top - 92) * f);
    }
  };
  for (const p of HILLS) peak(p.x, p.z, p.r, p.y);
  for (const p of OUTER) peak(p[0], p[1], p[2], p[3]);
  h += pk * smooth(520, 400, z + n1 * 40);
  h += rise * (rd - 0.42) * 30;
  h += rise * smooth(700, 1300, Math.hypot(x, z)) * (ridged(x * 0.0022, z * 0.0022, 4) * 190 - 20);
  // quartzite scarps: the Seshachalam skyline is stepped, not conical
  const st = 31, q = h / st + noise2(x * 0.006, z * 0.006) * 0.8, f = q - Math.floor(q);
  const ter = h + (smooth(0.5, 0.72, f) - f) * st;
  h = lerp(h, ter, (0.30 + 0.38 * smooth(-0.15, 0.35, noise2(x * 0.0085 + 9, z * 0.0085))) * smooth(18, 60, h));
  return h + fbm(x * 0.05, z * 0.05, 3) * 2.2 * smooth(0, 25, h);
}

export function terrainH(x, z) {
  let h = natural(x, z);
  // carve the pilgrim ridge
  if (z < 520 && z > -480) {
    const d = Math.abs(x - pathX(z));
    const wide = z > 190 ? 62 : 46;
    const w = smooth(4.5, wide, d);
    h = lerp(pathY(z) - 0.22, h, w * w * (2 - w));
  }
  for (const b of BRANCHES) {
    const x0 = pathX(b.z), t = clamp((x - x0) / (b.x1 - x0));
    const cx = lerp(x0, b.x1, t), d = Math.hypot(x - cx, z - b.z);
    h = lerp(lerp(pathY(b.z), b.y1, smooth(0.2, 1, t)) - 0.05, h, smooth(3, 26, d));
  }
  for (const f of FLATS) {
    const d = flatD(f, x, z);
    if (d < f.b) h = lerp(f.y - 0.12, h, smooth(0, f.b, d));
  }
  // the tank is dug out below its stepped banks
  return h - 5.5 * smooth(3.4, 0.4, Math.max(Math.abs(x - TANK.x) - TANK.w / 2, Math.abs(z - TANK.z) - TANK.d / 2));
}

// Walkable floor. Buildings register floor zones; everything else is terrain.
export const floors = []; // {x0,x1,z0,z1,y}
export function groundH(x, z) {
  for (const f of floors) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) return typeof f.y === 'function' ? f.y(x, z) : f.y;
  if (z < 470 && z > -430 && Math.abs(x - pathX(z)) < STEPS.width / 2 + 0.3) return pathY(z);
  return terrainH(x, z);
}

// Colliders: circles {x,z,r} and boxes {x0,x1,z0,z1}
export const colliders = [];
export function collide(p, rad = 0.35) {
  for (let k = 0; k < 2; k++) for (const c of colliders) {
    if (c.r) {
      const dx = p.x - c.x, dz = p.z - c.z, m = c.r + rad, d2 = dx * dx + dz * dz;
      if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2); p.x = c.x + (dx / d) * m; p.z = c.z + (dz / d) * m; }
    } else if (p.x > c.x0 - rad && p.x < c.x1 + rad && p.z > c.z0 - rad && p.z < c.z1 + rad) {
      const a = p.x - (c.x0 - rad), b = c.x1 + rad - p.x, e = p.z - (c.z0 - rad), f = c.z1 + rad - p.z;
      const m = Math.min(a, b, e, f);
      if (m === a) p.x -= a; else if (m === b) p.x += b; else if (m === e) p.z -= e; else p.z += f;
    }
  }
}
export const box = (x0, x1, z0, z1) => colliders.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });

// Where trees may not grow
const CLEAR = [
  { x: 0, z: 510, hx: 34, hz: 62 },
  { x: -1, z: -524, hx: 48, hz: 100 }, { x: 74, z: -474, hx: 36, hz: 52 },
  { x: -74, z: -185, r: 14.5 }, { x: 74, z: -285, r: 22 },
];
const OPEN = [[38, 760, 25], [-66, -181, 9], [-57, -177, 7], [-46, 735, 9], [-38, 742, 6]];
export function clearD(x, z) {
  for (const c of OPEN) { const d = Math.hypot(x - c[0], z - c[1]) - c[2]; if (d < 0) return -9; } // open water and the ground where figures stand
  let d = 1e9;
  for (const f of CLEAR) d = Math.min(d, flatD(f, x, z));
  if (z < 470 && z > -430) d = Math.min(d, Math.abs(x - pathX(z)) - 5.2);
  for (const b of BRANCHES) {
    const x0 = pathX(b.z);
    if (x > Math.min(x0, b.x1) - 3 && x < Math.max(x0, b.x1) + 3) d = Math.min(d, Math.abs(z - b.z) - 3.4);
  }
  d = Math.min(d, Math.hypot(x - (pathX(62) - 13), z - 62) - 9);
  // keep the western view open from the overlook
  if (x < pathX(62) - 12 && x > -75 && Math.abs(z - 62) < 12 + Math.abs(x) * 0.55) d = Math.min(d, 0);
  return d;
}
