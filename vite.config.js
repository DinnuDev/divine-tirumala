import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        -> dist/        normal multi-file production build
// `npm run build:single` -> dist-single/ one self-contained index.html (no external model loading)
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    define: { __EXTERNAL_MODELS__: JSON.stringify(!single) },
    publicDir: single ? false : 'public',
    plugins: single ? [viteSingleFile()] : [],
    build: {
      target: 'es2022',
      outDir: single ? 'dist-single' : 'dist',
      chunkSizeWarningLimit: 1600,
      assetsInlineLimit: single ? 100000000 : 4096,
    },
    server: { host: true },
  };
});
