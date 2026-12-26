# Tirumala: The Divine Journey

An interactive 3D pilgrimage from the foothills at Tirupati to the sanctum of Sri Venkateswara.
Built with Three.js, GSAP, custom GLSL and the Web Audio API.

## Run it

```
npm install
npm run dev            # development server
npm run build          # production build in dist/
npm run preview        # serve the production build
npm run build:single   # everything in one HTML file, in dist-single/
```

Serve `dist/` from any static host. It must be served over http(s), not opened as a file.
Needs WebGL 2.

## Controls

| | |
|---|---|
| Walk | W A S D or arrow keys. Shift to hurry. On touch, the pad |
| Look | Drag right to look right, up to look up. Settings can invert this, and has a mouse-capture option |
| Zoom | Wheel |
| Story of the nearest place | E, or click a marker |
| Film / walk | C |
| Pause the film or a scene | Space |
| Sound | M |
| Full screen | F. It opens in full screen by default; Settings can turn that off |

The film runs through all six chapters without a break, and you can leave or rejoin it at any point.
A short scene of grace follows each of the first five chapters, in the film and on first reaching the next chapter on foot. Each can be skipped, replayed from Settings, or turned off there.
Chapters unlock as you reach them. "Onward" always moves to the next one.

The screen is kept awake while the site is in view (`src/ui/Awake.js`, Screen Wake Lock API, https only).

## Install as an app

The production build is installable and keeps a copy for use without a connection. Chrome and Edge show "Install as an app" under the Begin button and in Settings. On iPhone and iPad use Share, Add to Home Screen; in Safari on a Mac use File, Add to Dock. `public/manifest.webmanifest` describes the app, `src/sw.js` is the service worker, and `vite.config.js` fills in its file list at build time. It needs https or localhost.

## Deploy on Render

`render.yaml` describes a static site. In Render choose New, Blueprint, and pick this repository.
Or choose New, Static Site, with build command `npm ci && npm run build` and publish directory `dist`.

## How it is made

Everything is generated in code when the page loads. There are no downloaded models, images or recordings.

- `core/layout.js` is the map: terrain height, route, levelled ground, walkable floors, colliders.
- `shaders/materials.glsl` bakes albedo, normal and AO/roughness/metalness maps on the GPU.
- `core/geo.js` sweeps mouldings around plans. `environments/Architecture.js` builds pillars, halls and gopurams from them.
- `core/sdf.js` sculpts figures as distance fields and turns them into meshes. Results are cached in IndexedDB.
- `shaders/atmosphere.glsl` is used by both the sky and all fog, so far hills fade into the right colour.
- `scene/PostProcessing.js` has its own ambient occlusion and volumetric light passes, because Three r188 no longer ships SSAO or GTAO passes for `WebGLRenderer`.
- `data/journey.js` holds the camera choreography. `data/puranicStories.js` and `data/graceScenes.js` hold every word of narrative.
- **Sky.** `effects/PhysicalSky.js` works out the sky's colour from Rayleigh, Mie and ozone scattering into a small table, redone when the sun moves. Sky, haze, clouds and reflections all read it.
- **Global illumination.** `scene/GlobalIllumination.js` bakes, while loading, how much sky each part of the land sees and the light its surroundings send back. `scene/PostProcessing.js` adds one bounce between surfaces on the screen (High and Ultra).
- **Fog.** `shaders/volumetricLight.glsl` marches through 3D noise lying in the valleys, lit by the sun and dimmed by cloud and object shadows.
- **Water.** `effects/Water.js`: summed waves, Fresnel, refraction to a real bed, colour lost with depth, caustics, light through crests, foam at the edge and rings under the falls.
- **Particles.** `effects/Particles.js`: leaves and petals, spray and lamp sparks, all placed by the vertex shader.
- **Camera path.** `FLIGHT` in `data/journey.js` is one flight over the whole route ("Fly the whole route" in Settings). `scene/CameraController.js` lifts it clear of the land, evens out its speed and leans into turns.
- **Ground.** `shaders/displace.glsl` shapes swells and stones. A finely cut square of ground follows the visitor and its vertices are really moved (`environments/Terrain.js`); it meets the coarse hills exactly at its border. Scarps are displaced along their normals while loading.
- **Clouds.** `effects/VolumetricClouds.js` marches a layer of 3D noise into a panorama of the sky, a few rows per frame, and blends from one finished panorama to the next. Reflections and light shafts read the same picture. Cloud shadows drift over the land.
- **Reflections.** `effects/Water.js` mirrors all four bodies of water, the polished sanctum floor, and damp patches in the plaza (High and Ultra).
- **Light shafts.** `shaders/volumetricLight.glsl` walks each eye ray through the sun's shadow map; `shaders/divineLight.glsl` adds long rays from behind hills and towers.
- **Colour.** `scene/ColorGrade.js` holds a grade for each part of the route, and the looks offered under Colour in Settings.
- `core/relief.js` is the carved frieze as a height function. Wall panels are modelled from it, and it matches the baked texture. High and Ultra add parallax depth; Light bakes the shading into the colour.
- `scene/GraceScenes.js` builds and moves the five scenes. Everything in them is a function of the scene's clock.
- Trees and ornament grow in and shrink away one by one in the vertex shader (`core/shared.js`), so nothing appears all at once.

### Replacing procedural assets with models

Put a `.glb` (Draco and KTX2 are supported) in `public/models/` and list it in `manifest.json`:

```json
{ "models": { "garuda": "garuda.glb" } }
```

Slots: `garuda`, `gopuram`, `anandaNilayam`, `deity`. A missing or broken file falls back to the procedural version.

### Quality and speed

Settings has Cinematic Ultra, High, Performance and Light. Light is for browsers that draw 3D on the processor because graphics acceleration is off or missing; it uses simple shading and no shadows or screen effects. The first visit picks one from the graphics hardware.
Each caps the pixels drawn per frame, whatever the screen size. If frames still run long, the app steps down one feature at a time and undoes any step that does not help (`SceneManager.adapt`).
All shaders are compiled and all meshes uploaded while loading, so nothing stalls on the way.
Terrain, clouds, forest density and texture size take effect on the next load.

## What is accurate and what is not

This is an artistic reconstruction, written without access to photographs or drawings.

- **Follows recorded descriptions, from memory:** the order of gateways and halls, a five-storeyed outer gopuram with seven kalasams, a three-storeyed vimana (two square, one circular) with one kalasam, the tank north of the temple, Varaha Swamy on its north-west bank, the seven hills and their names, and the iconography of the image.
- **Interpreted:** all ornament, sculpture, door panels, shrine details, the Garuda statue and the bathing place at Papavinasanam.
- **Compressed or arranged:** every distance outside the temple, and the positions of the seven hills.
- **The sanctum image is a devotional interpretation.** The sanctum is never photographed. Nothing on the figure is animated.
- **Narratives** are marked as scriptural narrative or devotional tradition, apart from history. No Sanskrit is quoted.

Have the texts in `data/puranicStories.js` and `data/graceScenes.js` and the iconography reviewed by someone with authority in the tradition before any public or temple use.

Not affiliated with Tirumala Tirupati Devasthanams. Fonts: Tiro Telugu and Hind (SIL Open Font License).
