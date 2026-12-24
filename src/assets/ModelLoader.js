// Optional external models. The project ships with none: every asset has a procedural version, so
// this is an upgrade path. Put a .glb in public/models/ and list it in public/models/manifest.json:
//   { "models": { "garuda": "garuda.glb" } }
// Any slot that is missing or fails to load silently keeps its procedural version.
export const SLOTS = ['garuda', 'gopuram', 'anandaNilayam', 'deity'];

export async function loadModels(renderer = globalThis.__tirumalaRenderer) {
  if (!__EXTERNAL_MODELS__) return {};
  let list;
  try {
    const r = await fetch('./models/manifest.json');
    if (!r.ok) return {};
    list = (await r.json()).models ?? {};
  } catch { return {}; }
  const names = Object.keys(list).filter((n) => SLOTS.includes(n));
  if (!names.length) return {};
  const [{ GLTFLoader }, { DRACOLoader }, { KTX2Loader }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/loaders/DRACOLoader.js'),
    import('three/examples/jsm/loaders/KTX2Loader.js'),
  ]);
  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader());
  const ktx = new KTX2Loader(); if (renderer) ktx.detectSupport(renderer);
  loader.setKTX2Loader(ktx);
  const out = {};
  await Promise.all(names.map(async (n) => {
    try { out[n] = (await loader.loadAsync('./models/' + list[n])).scene; } catch (e) { console.warn(`Model "${n}" could not be loaded; using the procedural version.`, e); }
  }));
  return out;
}
