/* Loads the files written by pipeline/export_map_data.py. The map draws the same
   GeoJSON files that are offered for download. */

export type View = 'all' | 'iron';
export type IronTag = '0km' | '1km' | '2km' | 'none' | 'gem mine';

export interface Mine {
  /** Row in the CSV for this view, as Excel numbers it (header = row 1). */
  row: number;
  id: string;
  shape: 'outline' | 'point';
  belt: string | null;
  area_ha: number | null;
  lat: number;
  lon: number;
  iron_tag: IronTag;
  iron_mine: string;
  iron_mine_km: number;
  iron_mine_lat: number;
  iron_mine_lon: number;
  iron_mine_location: string;
  iron_mine_status: string | null;
  iron_mine_id: string;
  checked_mineral: string | null;
  nearest_outline_km?: number | null;
  source_file: string;
  source_row: number;
  maps_link: string;
}

/** One iron mine in the GEM tracker. */
export interface GemMine {
  row: number; id: string; name: string; country: string; state: string | null; lat: number; lon: number;
  location: string; status: string; capacity_ttpa: number | null; gem_page: string; source_row: number; maps_link: string;
}
export type GemCollection = GeoJSON.FeatureCollection<GeoJSON.Point, GemMine>;

export type MineCollection = GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.Point, Mine>;

export type Cell = string | number | boolean | null;
interface SourceRow { row: number; values: Record<string, Cell> }
export interface SourceRows {
  maus: { file: string; table: string; total: number; rows: Record<string, Record<string, Cell>> };
  gem: { file: string; table: string; total: number; letters: Record<string, string>; rows: Record<string, SourceRow> };
}

export interface AppData { all: MineCollection; iron: MineCollection; gem: GemCollection; sources: SourceRows }

const url = (path: string) => `${import.meta.env.BASE_URL}${path}`;

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(url(path));
  if (!res.ok) throw new Error(`${path} could not be loaded (${res.status})`);
  return res.json() as Promise<T>;
}

export async function loadData(): Promise<AppData> {
  const [all, iron, gem, sources] = await Promise.all([
    getJson<MineCollection>('data/india_mines.geojson'),
    getJson<MineCollection>('data/iron_belt_mines.geojson'),
    getJson<GemCollection>('data/gem_iron_mines.geojson'),
    getJson<SourceRows>('data/source_rows.json'),
  ]);
  return { all, iron, gem, sources };
}

export const VIEWS: Record<View, { label: string; title: string; file: string }> = {
  all: { label: 'All mines', title: 'All mine outlines in India', file: 'india_mines' },
  iron: { label: 'Iron mines', title: 'Mines in the three iron belts', file: 'iron_belt_mines' },
};

type Ext = 'csv' | 'geojson' | 'kml';
export const dataFile = (view: View, ext: Ext) => url(`data/${VIEWS[view].file}.${ext}`);
export const gemFile = (ext: Ext) => url(`data/gem_iron_mines.${ext}`);

export interface Belt { id: string; name: string; states: string; bbox: [number, number, number, number] }
/** Same boxes as BELTS in pipeline/build_iron_inventory.py. */
export const BELTS: Belt[] = [
  { id: 'singhbhum_keonjhar', name: 'Singhbhum–Keonjhar', states: 'Jharkhand & Odisha', bbox: [84.9, 21.3, 86.0, 22.6] },
  { id: 'bailadila', name: 'Bailadila', states: 'Chhattisgarh', bbox: [80.9, 18.3, 81.6, 19.1] },
  { id: 'bellary_hospet_sandur', name: 'Bellary–Hospet–Sandur', states: 'Karnataka', bbox: [76.0, 14.6, 77.1, 15.5] },
];
export const INDIA: [number, number, number, number] = [68.5, 7.5, 97.0, 33.5];
export const beltName = (id: string | null) => BELTS.find((b) => b.id === id)?.name ?? null;

export const TAGS: Record<IronTag, { color: string; label: string }> = {
  '0km': { color: '#ff6a2b', label: 'Iron mine inside the outline' },
  '1km': { color: '#ffb52e', label: 'Iron mine within 1 km' },
  '2km': { color: '#ffe58f', label: 'Iron mine within 2 km' },
  none: { color: '#b9c9da', label: 'No iron mine within 2 km' },
  'gem mine': { color: '#f04bb3', label: 'Iron mine with no outline' },
};
export const TAG_ORDER: IronTag[] = ['0km', '1km', '2km', 'none', 'gem mine'];
export const ALL_COLOR = '#ffc94d';

/** List order: largest outline first, mines without an outline last. */
export const sortMines = (c: MineCollection) => c.features.map((f) => f.properties).sort((a, b) => (b.area_ha ?? -1) - (a.area_ha ?? -1));

/** Google Earth on the web, with a pin at the place and the camera 3 km above it. */
export const earthLink = (lat: number, lon: number) => `https://earth.google.com/web/search/${lat},${lon}/@${lat},${lon},0a,3000d,35y,0h,0t,0r`;

export const num = (v: number, digits = 1) => v.toLocaleString('en-IN', { maximumFractionDigits: digits });

/** What the location match says, in words. GEM marks some mine locations as approximate. */
export function ironEvidence(m: Mine): string {
  if (m.shape === 'point') return 'Listed as an iron ore mine';
  const km = `${num(m.iron_mine_km, 2)} km away`;
  const rough = m.iron_mine_location === 'approximate' && m.iron_mine_km > 0;
  if (m.iron_tag === 'none') return `No iron mine within 2 km. The nearest is ${km}`;
  if (rough) return `Possible match: the mine is ${km}, but its location is only approximate`;
  return m.iron_tag === '0km' ? 'An iron mine is located inside this outline' : `An iron mine is ${km}`;
}

/** What the original data suggests looking for at this site. A starting point, never the answer. */
export function reviewHint(m: Mine): string {
  if (m.shape === 'point') return 'GEM lists an iron mine here, but nobody has drawn its outline. Look for a pit near the point.';
  if (m.iron_tag === 'none') return 'No iron mine is close. This may be another kind of mine, or not a mine at all.';
  if (m.iron_mine_km === 0) return `${m.iron_mine} is inside this outline. If you can see a pit, it is probably iron.`;
  if (m.iron_mine_location === 'approximate') return `${m.iron_mine} may be here, but its location is only approximate. Look for a pit before you call it iron.`;
  return `${m.iron_mine} is ${num(m.iron_mine_km, 2)} km away, not inside. Check what this pit produces, because manganese mines can sit close to iron mines.`;
}

export interface SourceInfo {
  name: string; gives: string; licence: string; page: string; pageLabel: string; local: keyof typeof __LOCAL_FILES__;
}
export const SOURCES: Record<'maus' | 'gem', SourceInfo> = {
  maus: {
    name: 'Maus et al. 2022, Global-scale mining polygons v2', gives: 'The mine outlines',
    licence: 'CC BY-SA 4.0', page: 'https://doi.org/10.1594/PANGAEA.942325', pageLabel: 'PANGAEA', local: 'maus',
  },
  gem: {
    name: 'Global Energy Monitor, Global Iron Ore Mines Tracker, September 2026', gives: 'Iron mine names, locations and status',
    licence: 'CC BY 4.0', page: 'https://globalenergymonitor.org/projects/global-iron-ore-mines-tracker/', pageLabel: 'GEM', local: 'gem',
  },
};

/** A file kept in data/ and served by the plugin in vite.config.ts; null if it isn't on this computer. */
export function localFile(key: keyof typeof __LOCAL_FILES__) {
  const f = __LOCAL_FILES__[key];
  return f && { href: url(`files/${key}/${encodeURIComponent(f.name)}`), name: f.name, size: fileSize(f.bytes) };
}
const fileSize = (b: number) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
