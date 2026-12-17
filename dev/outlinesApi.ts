import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { ReviewError, slugify } from '../src/lib/reviewFile.ts';
import { cleanOutline, formatOutlines, parseOutlines, type OutlineFile } from '../src/lib/outlineFile.ts';
import { pathOf, readChange, serve } from './http.ts';

/* Saves the outlines drawn on the website to outlines/<name>.geojson, one file per reviewer. The
   original outlines in public/data are never written to. */

const DIR = 'outlines';
const fileOf = (slug: string) => join(DIR, `${slug}.geojson`);

function readOne(slug: string): OutlineFile {
  if (slug !== slugify(slug) || !existsSync(join('reviews', `${slug}.json`))) throw new ReviewError(`There is no review called "${slug}".`);
  return existsSync(fileOf(slug)) ? parseOutlines(slug, readFileSync(fileOf(slug), 'utf8')) : { slug, next: 1, features: [] };
}

function write(file: OutlineFile) {
  mkdirSync(DIR, { recursive: true });
  // Write beside the file and swap it in, so a crash can never leave half a file.
  const temp = join(DIR, `.${file.slug}.tmp`);
  writeFileSync(temp, formatOutlines(file), 'utf8');
  renameSync(temp, fileOf(file.slug));
}

function readAll(): { files: OutlineFile[]; problems: string[] } {
  const files: OutlineFile[] = [], problems: string[] = [];
  for (const f of existsSync(DIR) ? readdirSync(DIR).filter((n) => n.endsWith('.geojson')).sort() : []) {
    try {
      files.push(readOne(f.slice(0, -'.geojson'.length)));
    } catch (e) {
      problems.push(`${DIR}/${f} can't be read: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return { files, problems };
}

async function handle(req: IncomingMessage): Promise<unknown> {
  const [slug, id] = pathOf(req);
  if (req.method === 'GET' && !slug) return readAll();
  const data = await readChange(req);
  if (!slug) throw new ReviewError('That request is not supported.');
  const file = readOne(slug), now = new Date().toISOString();

  if (req.method === 'POST' && !id) {
    const made = cleanOutline(`${slug}-${String(file.next).padStart(3, '0')}`, data, now, now);
    file.features.push(made);
    file.next += 1;
    write(file);
    return { file, saved: made };
  }
  const at = file.features.findIndex((f) => f.properties.id === id);
  if (at < 0) throw new ReviewError(`There is no outline called "${id}".`);
  if (req.method === 'PUT') {
    const saved = cleanOutline(id, data, file.features[at].properties.created, now);
    file.features[at] = saved;
    write(file);
    return { file, saved };
  }
  if (req.method === 'DELETE') {
    file.features.splice(at, 1);
    write(file);
    return { file, saved: null };
  }
  throw new ReviewError('That request is not supported.');
}

export function outlinesApi(): Plugin {
  let outDir = 'dist';
  return {
    name: 'geoexplore-outlines',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir); },
    configureServer(server) { serve(server, '/api/outlines', handle); },
    closeBundle() { writeFileSync(join(outDir, 'outlines.json'), JSON.stringify(readAll()), 'utf8'); },
  };
}
