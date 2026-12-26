// Assembles the whole continuous world in stages so that the loading screen can report real progress.
import * as THREE from 'three';
import { Builder, detail } from '../core/geo.js';
import { bakeGI } from './GlobalIllumination.js';
import { buildTerrain } from '../environments/Terrain.js';
import { buildVegetation } from '../environments/Vegetation.js';
import { buildFoothills } from '../environments/Foothills.js';
import { buildAlipiri } from '../environments/Alipiri.js';
import { buildSevenHills } from '../environments/SevenHills.js';
import { buildForest } from '../environments/TirumalaForest.js';
import { buildTemple } from '../environments/TempleComplex.js';
import { buildVimana } from '../environments/AnandaNilayam.js';
import { buildSanctum } from '../environments/Sanctum.js';
import { buildPilgrims } from '../environments/Pilgrims.js';
import { loadFigures } from '../environments/Architecture.js';
import { buildMist } from '../effects/VolumetricFog.js';
import { noReflect } from '../effects/Water.js';
import { Fire } from '../effects/Fire.js';
import { buildDust, buildSmoke } from '../effects/DivineParticles.js';
import { buildLeaves, buildSpray, buildSparks } from '../effects/Particles.js';
import { YP } from '../core/layout.js';
import { buildBirds } from '../effects/Birds.js';

export async function buildWorld({ scene, assets, q, step, lighting, camera }) {
  detail.k = q.geo; detail.relief = q.relief; detail.lite = !!q.lite; const fire = new Fire(), ctx = { assets, q, fire, camera, smoke: [], waters: [], updates: [], zones: [] };
  await step(0.05, 'Mixing colours'); await assets.tex.prepare();
  await step(0.14, 'Raising the hills'); ctx.terrain = buildTerrain(assets, q); scene.add(ctx.terrain); if (!q.lite) bakeGI(q);
  await step(0.22, 'Carving stone and gold'); for (const n of assets.tex.names()) { assets.tex.bake(n); } assets.library(); assets.setInteriorEnv(lighting.roomEnv()); await assets.loadExternal();
  await step(0.30, 'Shaping the guardians'); ctx.figs = await loadFigures(q.sdf);
  // each area is its own group with its own builder, so distant areas can be switched off whole
  const area = async (p, text, fns, z0, z1, far) => { await step(p, text); const g = new THREE.Group(); ctx.group = g; ctx.B = new Builder(assets.mats); ctx.B.lite = !q.ao; ctx.B.orn = q.orn ?? 1; ctx.B.near = q.near; for (const f of fns) await f(ctx); ctx.B.build(g); scene.add(g); ctx.zones.push({ g, z0, z1, far }); };
  await area(0.36, 'Laying the road from Tirupati', [buildFoothills], 440, 980, 420);
  await area(0.42, 'Setting the steps of Alipiri', [buildAlipiri], 180, 530, 900);
  await area(0.52, 'Opening the seven hills', [buildSevenHills], -400, 640, 1000);
  await area(0.58, 'Leading water to the tirthas', [buildForest], -430, 190, 560);
  await area(0.66, 'Raising the temple', [buildTemple], -620, -420, 620);
  await area(0.76, 'Gilding the Ananda Nilayam', [buildVimana], -580, -550, 640);
  await area(0.82, 'Lighting the sanctum', [buildSanctum], -575, -533, 90);
  await area(0.88, 'Welcoming pilgrims', [buildPilgrims], -540, 530, 700);
  await step(0.92, 'Planting the forest'); const veg = buildVegetation(assets, q); scene.add(veg); ctx.veg = veg;
  await step(0.97, 'Letting in the morning'); ctx.mist = buildMist(q); ctx.dust = buildDust(q); ctx.birds = buildBirds(q); scene.add(ctx.mist, ctx.dust, ctx.birds, buildSmoke(ctx.smoke), fire.build(q.lite ? 2 : 5));
  if (!q.lite) { // spray where each fall lands, leaves through the forest, sparks from the lamps
    const s = [{ x: -81.2, y: YP - 4.8, z: -185, r: 1.3, rz: 2.4, v: 4.4, n: 900 }, { x: -82, y: YP - 4.8, z: -181, r: 0.6, v: 2.6, n: 160 }]; for (let i = 0; i < 7; i++) s.push({ x: 80.9, y: YP - 3.8, z: -294 + i * 3, r: 0.28, v: 2.1, n: 130 }); for (const f of ctx.valleyFalls) { const e = f.at(-1); s.push({ x: e[0], y: e[1], z: e[2], r: 4, v: 7, n: 200 }); }
    ctx.leaves = buildLeaves(q); const spray = buildSpray(s, q); scene.add(ctx.leaves, spray, buildSparks(fire.list, q)); noReflect.push(ctx.leaves, spray); }
  scene.add(...ctx.rootLights); noReflect.push(ctx.mist, ctx.dust, scene.getObjectByName('smoke'));
  return ctx;
}
