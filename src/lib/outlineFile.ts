/* What a file of drawn outlines holds, and the checks an outline must pass. Shared by the website
   and by the dev server that saves it (dev/outlinesApi.ts). */
import { ReviewError } from './reviewFile.ts';
import { pixelsOf, validZone } from './pixels.ts';

/** [longitude, latitude] in WGS 84, the order GeoJSON uses. */
export type Point = [number, number];
export type Ring = Point[];

export interface OutlineInfo {
  id: string;
  /** The site it belongs to, or null for a mine that is not in the original data. */
  mine_id: string | null;
  /** `copy` started from the original outline, `new` from an empty map, `google-earth` from a KML file drawn there. */
  made: 'new' | 'copy' | 'google-earth';
  /** The background that was showing when the last corner was placed. */
  drawn_on: 'sentinel-2' | 'photo' | 'google-earth';
  /** The exact Sentinel-2 image it was checked on. Train on this one, so image and outline match. */
  sentinel_id: string | null;
  sentinel_date: string | null;
  photo_date: string | null;
  area_ha: number;
  /** The pixel version: how many 10 m Sentinel-2 squares the model learns as mine, on the grid of this UTM zone. */
  pixel_epsg: number;
  pixel_squares: number;
  pixel_area_ha: number;
  created: string;
  updated: string;
}
export interface Outline {
  type: 'Feature'; properties: OutlineInfo; geometry: { type: 'Polygon'; coordinates: Ring[] };
  /** The pixel version itself, along the edges of the squares. Programs that do not know it ignore it. */
  pixels: { type: 'MultiPolygon'; coordinates: Ring[][] };
}
/** What the page sends. The server adds the id, area and dates. */
export type OutlineDraft = Omit<OutlineInfo, 'id' | 'area_ha' | 'pixel_squares' | 'pixel_area_ha' | 'created' | 'updated' | 'pixel_epsg'> & { ring: Ring; pixel_epsg: number | null };

/** One person's outlines: outlines/<slug>.geojson. `next` is never reused, so an id always means one outline. */
export interface OutlineFile { slug: string; next: number; features: Outline[] }

/** 7 decimals is about 1 cm. */
const round = (v: number) => Math.round(v * 1e7) / 1e7;
const INDIA = { lon: [68, 98], lat: [6, 38] };
const MIN_HA = 0.01;

/** Area on the WGS 84 ellipsoid, from latitudes that keep areas equal. */
export function areaHa(ring: Ring): number {
  const e2 = 0.00669437999014, e = Math.sqrt(e2), a = 6378137, rad = Math.PI / 180;
  const q = (lat: number) => {
    const s = Math.sin(lat * rad);
    return (1 - e2) * (s / (1 - e2 * s * s) + Math.log((1 + e * s) / (1 - e * s)) / (2 * e));
  };
  let sum = 0;
  for (let i = 1; i < ring.length; i++) sum += (ring[i][0] - ring[i - 1][0]) * rad * (q(ring[i][1]) + q(ring[i - 1][1]));
  return Math.abs((sum * a * a) / 4) / 1e4;
}

const side = (a: Point, b: Point, c: Point) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const within = (a: Point, b: Point, c: Point) =>
  Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <= Math.max(a[1], b[1]);
function meet(a: Point, b: Point, c: Point, d: Point): boolean {
  const [p, q, r, s] = [side(a, b, c), side(a, b, d), side(c, d, a), side(c, d, b)];
  if (p !== q && r !== s) return true;
  return (p === 0 && within(a, b, c)) || (q === 0 && within(a, b, d)) || (r === 0 && within(c, d, a)) || (s === 0 && within(c, d, b));
}

/** Rounds, closes and winds a ring the way GeoJSON asks, and drops corners that repeat the one before. */
export function tidy(input: unknown): Ring {
  if (!Array.isArray(input)) throw new ReviewError('The outline has no corners.');
  const ring: Ring = [];
  for (const p of input as unknown[]) {
    if (!Array.isArray(p) || typeof p[0] !== 'number' || typeof p[1] !== 'number' || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) throw new ReviewError('A corner has no valid coordinates.');
    const next: Point = [round(p[0]), round(p[1])], last = ring.at(-1);
    if (!last || last[0] !== next[0] || last[1] !== next[1]) ring.push(next);
  }
  if (ring.length > 1 && (ring[0][0] !== ring.at(-1)![0] || ring[0][1] !== ring.at(-1)![1])) ring.push([...ring[0]]);
  let turn = 0;
  for (let i = 1; i < ring.length; i++) turn += (ring[i][0] - ring[i - 1][0]) * (ring[i][1] + ring[i - 1][1]);
  return turn > 0 ? ring.reverse() : ring;
}

/** What is wrong with a tidy ring, in words for the person drawing it, or null when it is fine. */
export function problemWith(ring: Ring): string | null {
  if (ring.length < 4) return 'An outline needs at least 3 corners.';
  if (ring.length > 2001) return 'An outline can have 2,000 corners at most.';
  if (ring.some(([lon, lat]) => lon < INDIA.lon[0] || lon > INDIA.lon[1] || lat < INDIA.lat[0] || lat > INDIA.lat[1])) {
    return 'A corner is outside India.';
  }
  const n = ring.length - 1;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // neighbours across the first corner
      if (meet(ring[i], ring[i + 1], ring[j], ring[j + 1])) return 'Two sides cross each other. Move a corner so they do not.';
    }
  }
  return areaHa(ring) < MIN_HA ? 'The outline is too small.' : null;
}

const word = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export function cleanOutline(id: string, d: Partial<OutlineDraft>, created: string, updated: string): Outline {
  const ring = tidy(d.ring), problem = problemWith(ring);
  if (problem) throw new ReviewError(problem);
  const px = pixelsOf(ring, validZone(d.pixel_epsg) ? d.pixel_epsg : null);
  if (!px.squares) throw new ReviewError('The outline does not cover the middle of any 10 m Sentinel-2 square, so the model would learn nothing from it.');
  return {
    type: 'Feature',
    properties: {
      id, mine_id: word(d.mine_id, 60), made: d.made === 'copy' || d.made === 'google-earth' ? d.made : 'new', drawn_on: d.drawn_on === 'photo' || d.drawn_on === 'google-earth' ? d.drawn_on : 'sentinel-2',
      sentinel_id: word(d.sentinel_id, 80), sentinel_date: day(d.sentinel_date), photo_date: day(d.photo_date),
      area_ha: Math.round(areaHa(ring) * 100) / 100, pixel_epsg: px.epsg, pixel_squares: px.squares, pixel_area_ha: px.squares / 100, created, updated,
    },
    geometry: { type: 'Polygon', coordinates: [ring] },
    pixels: { type: 'MultiPolygon', coordinates: px.polygons },
  };
}

export function parseOutlines(slug: string, raw: string): OutlineFile {
  const d = JSON.parse(raw) as { next?: number; features?: Outline[] };
  const features = (d.features ?? []).map((f) =>
    cleanOutline(f.properties.id, { ...f.properties, ring: f.geometry.coordinates[0] }, f.properties.created ?? '', f.properties.updated ?? ''));
  const used = features.map((f) => Number(/-(\d+)$/.exec(f.properties.id)?.[1] ?? 0));
  return { slug, next: Math.max(d.next ?? 1, ...used.map((n) => n + 1)), features };
}

/** Plain GeoJSON that QGIS and Python can open, with one outline per line so git shows what changed. */
export const formatOutlines = (f: OutlineFile) =>
  `{\n"type": "FeatureCollection",\n"next": ${f.next},\n"features": [${f.features.length ? `\n${f.features.map((x) => JSON.stringify(x)).join(',\n')}\n` : ''}]\n}\n`;
