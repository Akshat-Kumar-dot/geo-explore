import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import {
  ReviewError, STARTER_TAGS, cleanSite, cleanTags, formatReview, parseReview, slugify, type Review,
} from '../src/lib/reviewFile.ts';

/* Saves reviews from the website to reviews/<name>.json. This runs only in `npm run dev`, on your
   own computer. A production build gets a read-only copy of every review instead. */

const DIR = 'reviews';
const MAX_BODY = 500_000;
const fileOf = (slug: string) => join(DIR, `${slug}.json`);

function readOne(slug: string): Review {
  if (slug !== slugify(slug) || !existsSync(fileOf(slug))) throw new ReviewError(`There is no review called "${slug}".`);
  return parseReview(slug, readFileSync(fileOf(slug), 'utf8'));
}

function write(review: Review): Review {
  mkdirSync(DIR, { recursive: true });
  // Write beside the file and swap it in, so a crash can never leave half a review.
  const temp = join(DIR, `.${review.slug}.tmp`);
  writeFileSync(temp, formatReview(review), 'utf8');
  renameSync(temp, fileOf(review.slug));
  return review;
}

/** Every review that can be read, plus a message for any file that can't (a bad git merge, say). */
function readAll(): { reviews: Review[]; problems: string[] } {
  const reviews: Review[] = [], problems: string[] = [];
  const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith('.json')).sort() : [];
  for (const f of files) {
    try {
      reviews.push(readOne(f.slice(0, -5)));
    } catch (e) {
      problems.push(`${DIR}/${f} can't be read: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return { reviews, problems };
}

async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  let raw = '';
  for await (const chunk of req) {
    raw += String(chunk);
    if (raw.length > MAX_BODY) throw new ReviewError('That is too much to save at once.');
  }
  return JSON.parse(raw || '{}') as Record<string, unknown>;
}

async function handle(req: IncomingMessage): Promise<unknown> {
  const [slug, part, id] = (req.url ?? '/').split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);
  if (req.method === 'GET' && !slug) return readAll();

  // Only this website may write: a page on another site can't send JSON here with a matching origin.
  const { origin, host } = req.headers;
  if (!origin || new URL(origin).host !== host || !req.headers['content-type']?.startsWith('application/json')) {
    throw new ReviewError('Reviews can only be changed from the GeoExplore page.');
  }
  const data = await body(req);
  const now = new Date().toISOString();

  if (req.method === 'POST' && !slug) {
    const name = typeof data.name === 'string' ? data.name.trim().slice(0, 40) : '';
    const next = slugify(name);
    if (!next) throw new ReviewError('Use a name with at least one English letter or number.');
    if (existsSync(fileOf(next))) throw new ReviewError(`There is already a review called "${next}".`);
    return write({ slug: next, name, created: now, tags: STARTER_TAGS, sites: {} });
  }
  if (req.method === 'PUT' && slug && part === 'sites' && /^[\w.-]{1,60}$/.test(id ?? '')) {
    const review = readOne(slug);
    const entry = cleanSite(data, review.tags, now);
    if (entry) review.sites[id] = entry; else delete review.sites[id];
    return write(review);
  }
  if (req.method === 'PUT' && slug && part === 'tags') {
    const review = readOne(slug);
    review.tags = cleanTags(data.tags);
    // A deleted tag comes off every site that had it.
    const known = new Set(review.tags.map((t) => t.id));
    for (const s of Object.values(review.sites)) s.tags = s.tags.filter((t) => known.has(t));
    return write(review);
  }
  throw new ReviewError('That request is not supported.');
}

export function reviewsApi(): Plugin {
  let outDir = 'dist';
  return {
    name: 'geoexplore-reviews',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir); },
    configureServer(server) {
      server.middlewares.use('/api/reviews', (req: IncomingMessage, res: ServerResponse) => {
        const send = (code: number, value: unknown) => {
          res.statusCode = code;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(value));
        };
        handle(req).then((v) => send(200, v), (e: unknown) =>
          send(e instanceof ReviewError ? 400 : 500, { error: e instanceof Error ? e.message : String(e) }));
      });
    },
    closeBundle() { writeFileSync(join(outDir, 'reviews.json'), JSON.stringify(readAll()), 'utf8'); },
  };
}
