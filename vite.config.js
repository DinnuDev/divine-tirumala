import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        -> dist/        normal multi-file production build
// `npm run build:single` -> dist-single/ one self-contained index.html (no external model loading)

// Makes the build installable: links the manifest and icons, and writes sw.js with the list of files to keep
// for use without a connection. Older font formats and the optional model decoders are left out.
const installable = () => ({
  name: 'installable', apply: 'build',
  transformIndexHtml: () => [['manifest', './manifest.webmanifest'], ['icon', './icons/icon.svg', 'image/svg+xml'], ['apple-touch-icon', './icons/apple-180.png']].map(([rel, href, type]) => ({ tag: 'link', attrs: type ? { rel, href, type } : { rel, href }, injectTo: 'head' })),
  writeBundle({ dir }) {
    const keep = readdirSync(dir + '/assets').filter((f) => /^index-.*\.(js|css)$|\.woff2$/.test(f)).map((f) => './assets/' + f), files = ['./', './manifest.webmanifest', './models/manifest.json', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', ...keep];
    const src = readFileSync('src/sw.js', 'utf8'), h = createHash('sha1').update(src).update(readFileSync(dir + '/index.html')); for (const f of files.slice(1)) h.update(f).update(readFileSync(dir + f.slice(1)));
    writeFileSync(dir + '/sw.js', src.replace('__FILES__', JSON.stringify(files)).replace('__VERSION__', h.digest('hex').slice(0, 10)));
  },
});

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    define: { __EXTERNAL_MODELS__: JSON.stringify(!single), __INSTALLABLE__: JSON.stringify(!single) },
    publicDir: single ? false : 'public',
    plugins: single ? [viteSingleFile()] : [installable()],
    build: {
      target: 'es2022',
      outDir: single ? 'dist-single' : 'dist',
      chunkSizeWarningLimit: 1600,
      assetsInlineLimit: single ? 100000000 : 4096,
    },
    server: { host: true },
  };
});
