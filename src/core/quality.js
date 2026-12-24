export const isMobile = matchMedia('(pointer: coarse)').matches;
// px: most pixels drawn per frame, whatever the size of the screen. reach: metres of fully modelled forest.
export const PRESETS = {
  ultra: { label: 'Cinematic Ultra', dpr: 2, px: 5.2e6, shadow: 4096, texBig: 2048, tex: 1024, cols: 420, rows: 600, trees: 1, grass: 1, reach: 112, ao: 1, msaa: 4, bloom: true, rays: true, reflect: 1024, particles: 1, sdf: 1 },
  high: { label: 'High', dpr: 1.5, px: 2.3e6, shadow: 2048, texBig: 1024, tex: 1024, cols: 320, rows: 460, trees: 0.75, grass: 0.55, reach: 94, ao: 1, msaa: 4, bloom: true, rays: true, reflect: 512, particles: 0.7, sdf: 0.85 },
  performance: { label: 'Performance', dpr: 1.5, px: 1.0e6, shadow: 1024, texBig: 1024, tex: isMobile ? 512 : 1024, cols: 220, rows: 320, trees: 0.45, grass: 0.28, reach: isMobile ? 64 : 76, ao: 0, msaa: 0, bloom: true, rays: false, reflect: isMobile ? 0 : 384, particles: 0.4, sdf: 0.75 },
};
// First visit: phones, tablets and integrated graphics start light; dedicated graphics start on High.
export function defaultPreset() {
  if (isMobile) return 'performance';
  try {
    const gl = document.createElement('canvas').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (/swiftshader|llvmpipe|basic render|mali|adreno|powervr/i.test(n) || (/intel/i.test(n) && !/arc/i.test(n)) || /radeon(\(tm\))? (graphics|vega)/i.test(n)) return 'performance';
  } catch { return 'performance'; }
  return 'high';
}
