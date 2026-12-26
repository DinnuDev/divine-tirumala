// An iPad calls itself a Mac, and with a trackpad or mouse attached it no longer reports a coarse pointer.
export const isMobile = matchMedia('(pointer: coarse)').matches || (/Macintosh|iPad/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
// px: most pixels drawn per frame, whatever the size of the screen. reach: metres of fully modelled forest.
// disp: [cells, half width in metres] of the displaced ground around the visitor. clouds: [width, height, steps, frames per redraw] of the cloud panorama. rays: samples along each volumetric shaft. fog: samples through the valley mist. gi: cells across the map of bounced light.
// geo: how finely curved parts are cut. leaf: leaf cards per twig. leafUp: sharpness of leaf textures. detail: close-up grain and weathering.
export const PRESETS = {
  ultra: { label: 'Cinematic Ultra', relief: [28, 38], near: 1.6, depth: true, dpr: 2, px: 5.2e6, shadow: 4096, texBig: 2048, tex: 2048, aniso: 16, detail: true, geo: 2, leaf: 5, leafUp: 2, cols: 620, rows: 880, trees: 1.35, grass: 1.7, reach: 130, ao: 1, msaa: 4, bloom: true, rays: 30, fog: 34, gi: 256, disp: [300, 40], clouds: [3072, 960, 64, 40], reflect: 1024, particles: 1, sdf: 1.4 },
  high: { label: 'High', relief: [20, 28], near: 1.25, depth: true, dpr: 1.5, px: 2.3e6, shadow: 2048, texBig: 2048, tex: 1024, aniso: 16, detail: true, geo: 1.5, leaf: 4, leafUp: 2, cols: 480, rows: 680, trees: 1, grass: 1, reach: 100, orn: 0.75, ao: 1, msaa: 4, bloom: true, rays: 20, fog: 24, gi: 224, disp: [220, 34], clouds: [2048, 768, 48, 40], reflect: 768, particles: 0.7, sdf: 1.15 },
  performance: { label: 'Performance', relief: isMobile ? [9, 13] : [14, 20], near: isMobile ? 0.8 : 1, depth: !isMobile, dpr: 1.5, px: 1.0e6, shadow: 1024, texBig: isMobile ? 1024 : 2048, tex: isMobile ? 512 : 1024, aniso: 8, detail: !isMobile, geo: isMobile ? 1 : 1.2, leaf: 3, leafUp: isMobile ? 1 : 2, cols: 300, rows: 430, trees: isMobile ? 0.5 : 0.6, grass: isMobile ? 0.3 : 0.45, reach: isMobile ? 66 : 80, orn: isMobile ? 0.4 : 0.55, ao: 0, msaa: 0, bloom: true, rays: isMobile ? 0 : 10, fog: isMobile ? 10 : 15, gi: isMobile ? 128 : 192, disp: isMobile ? [80, 18] : [130, 26], clouds: isMobile ? [1536, 320, 36, 64] : [1536, 512, 32, 48], reflect: isMobile ? 256 : 384, particles: 0.4, sdf: 0.9 },
  // for browsers that draw 3D on the processor: simple shading, no shadows, reflections or screen effects
  light: { label: 'Light, for computers without a graphics card', lite: true, relief: [7, 11], near: 0.55, dpr: 1, px: 2.4e5, shadow: 16, texBig: 1024, tex: 512, aniso: 2, geo: 1, leaf: 3, leafUp: 1, cols: 170, rows: 260, trees: 0.32, grass: 0.14, reach: 48, orn: 0.3, ao: 0, msaa: 0, bloom: false, rays: 0, reflect: 0, particles: 0.12, sdf: 0.68 },
};
const SOFT = /swiftshader|llvmpipe|softpipe|basic render|software/i;
// First visit: phones, tablets and integrated graphics start light; dedicated graphics start on High.
let name;
export function gpuName() {
  if (name !== undefined) return name;
  try { const gl = document.createElement('canvas').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'); name = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { name = ''; }
  return name;
}
export const softwareDrawn = () => SOFT.test(gpuName());
export function defaultPreset() {
  const n = gpuName(); if (softwareDrawn()) return 'light'; if (isMobile) return 'performance';
  return !n || /mali|adreno|powervr/i.test(n) || (/intel/i.test(n) && !/arc/i.test(n)) || /radeon(\(tm\))? (graphics|vega)/i.test(n) ? 'performance' : 'high';
}
