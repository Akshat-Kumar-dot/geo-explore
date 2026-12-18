import { copyFileSync, createReadStream, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { outlinesApi } from './dev/outlinesApi.ts';
import { reviewsApi } from './dev/reviewsApi.ts';

/* The original datasets live in data/raw, which git ignores because of its size. Only the
   files named here can be downloaded from the site. They are read from where they are in
   development and copied into dist/files by a build, so there is never a second copy. */
const gemDir = 'data/raw/gem';
const gem = existsSync(gemDir) ? readdirSync(gemDir).filter((f) => f.endsWith('.xlsx') && !f.startsWith('~$')).sort().at(-1) : undefined;
const FILES: Record<string, string> = {
  maus: 'data/raw/global_mining_polygons_v2.gpkg',
  gem: gem ? join(gemDir, gem) : '',
};
const found = Object.entries(FILES).filter(([, path]) => path && existsSync(path));

function localFiles(): Plugin {
  let outDir = 'dist';
  return {
    name: 'geoexplore-local-files',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir); },
    configureServer(server) {
      server.middlewares.use('/files', (req, res, next) => {
        const key = (req.url ?? '').split('/')[1];
        const path = found.find(([k]) => k === key)?.[1];
        if (!path) { next(); return; }
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Length', statSync(path).size);
        res.setHeader('Content-Disposition', `attachment; filename="${basename(path)}"`);
        createReadStream(path).pipe(res);
      });
    },
    closeBundle() {
      for (const [key, path] of found) {
        mkdirSync(join(outDir, 'files', key), { recursive: true });
        copyFileSync(path, join(outDir, 'files', key, basename(path)));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), localFiles(), reviewsApi(), outlinesApi()],
  define: {
    __LOCAL_FILES__: JSON.stringify(Object.fromEntries(Object.keys(FILES).map((key) => {
      const path = found.find(([k]) => k === key)?.[1];
      return [key, path ? { name: basename(path), bytes: statSync(path).size } : null];
    }))),
  },
  // maplibre ships its worker as a separate module; pre-bundling rewrites the
  // worker URL and the GeoJSON worker then never responds.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  server: { port: 5173 },
});
