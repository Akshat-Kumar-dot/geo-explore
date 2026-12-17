import { useCallback, useEffect, useRef, useState } from 'react';
import type { IronTag, Mine, MineCollection } from './data';
import type { Review, SiteReview, SiteStatus, Tag, TagStatus } from './reviewFile';

export type { Review, SiteReview, SiteStatus, Tag, TagStatus } from './reviewFile';

/** Reviews are saved by the dev server; a built copy of the site can only show them. */
export const CAN_SAVE = import.meta.env.DEV;

export const STATUS: Record<SiteStatus, { label: string; color: string; meaning: string }> = {
  todo: { label: 'Not reviewed', color: '#b9c9da', meaning: 'Not finished yet, so it is left out of the training CSV.' },
  reviewed: { label: 'Reviewed', color: '#4ade80', meaning: 'Finished, so it goes into the training CSV.' },
  check: { label: 'Check again', color: '#facc15', meaning: 'Needs another look, so it is left out of the training CSV.' },
};
export const STATUS_ORDER: SiteStatus[] = ['todo', 'reviewed', 'check'];

export const TAG_STATUS: Record<TagStatus, { label: string; csv: string }> = {
  mine: { label: 'Mine', csv: 'mine' },
  not_mine: { label: 'Not a mine', csv: 'not_mine' },
  unsure: { label: 'Unsure', csv: 'unsure' },
  note: { label: 'Just a note', csv: '' },
};

const EMPTY: SiteReview = { status: 'todo', tags: [], note: '', updated: '' };
export const siteOf = (r: Review, id: string): SiteReview => r.sites[id] ?? EMPTY;
export const tagsOf = (r: Review, id: string): Tag[] => r.tags.filter((t) => siteOf(r, id).tags.includes(t.id));

/** On the map a site takes the colour of its first tag, or of its status while it has no tag. */
export const siteColor = (r: Review, id: string) => tagsOf(r, id)[0]?.color ?? STATUS[siteOf(r, id).status].color;

/** The training label its tags add up to. Tags that disagree are reported, never guessed. */
export function labelOf(tags: Tag[]): string {
  const said = new Set(tags.map((t) => t.status));
  if (said.has('mine') && said.has('not_mine')) return 'conflict';
  if (said.has('unsure')) return 'unsure';
  return said.has('mine') ? 'mine' : said.has('not_mine') ? 'not_mine' : '';
}

/** Inside a review the map and list show either the reviewer's tags or what the original data says. */
export type Show = 'tags' | 'original';

export interface Filter { status: SiteStatus | null; tags: string[]; iron: IronTag[] }
export const NO_FILTER: Filter = { status: null, tags: [], iron: [] };
export const passes = (r: Review, f: Filter, m: Mine) => {
  const s = siteOf(r, m.id);
  return (!f.status || s.status === f.status)
    && (!f.tags.length || f.tags.some((t) => s.tags.includes(t)))
    && (!f.iron.length || f.iron.includes(m.iron_tag));
};

/** True while a key press belongs to a text box, a dialog or the drawing tool, so shortcuts must leave it alone. */
export const isTyping = () => Boolean(document.activeElement?.matches('textarea, select, input:not([type=checkbox])') || document.querySelector('dialog[open], [data-drawing]'));

/* ------------------------------ loading and saving ------------------------------ */

const API = '/api/reviews';
const ME = 'geoexplore-reviewer';

/** The dev server did not answer, so the change is still good and can be sent again. */
class NotRunning extends Error {}

export async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  } catch {
    throw new NotRunning('GeoExplore has stopped.');
  }
  const data = await res.json().catch(() => null) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new Error(data?.error ?? `The server answered ${res.status}`);
  return data;
}

export function useReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(0);
  const [me, setMeState] = useState(() => { try { return localStorage.getItem(ME); } catch { return null; } });
  const latest = useRef(reviews);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const waiting = useRef(0);
  const saves = useRef(0);
  /** Site changes that could not be sent because the server was down, by "review/site". */
  const unsent = useRef(new Map<string, { slug: string; id: string; entry: SiteReview }>());

  const put = useCallback((next: Review[]) => { latest.current = next; setReviews(next); }, []);
  const replace = useCallback((r: Review) => {
    put([...latest.current.filter((x) => x.slug !== r.slug), r].sort((a, b) => a.slug.localeCompare(b.slug)));
  }, [put]);

  const reload = useCallback(async () => {
    // Reading the files now would wipe changes that have not reached them yet.
    if (unsent.current.size) return;
    const before = saves.current;
    const got = await call<{ reviews: Review[]; problems: string[] }>(CAN_SAVE ? API : `${import.meta.env.BASE_URL}reviews.json`);
    // A save that started meanwhile is newer than this answer.
    if (!waiting.current && saves.current === before && !unsent.current.size) { put(got.reviews); setProblems(got.problems); }
  }, [put]);

  useEffect(() => {
    const load = () => { if (!waiting.current) reload().catch((e: Error) => setError(`${e.message} Start it again with "npm run dev".`)); };
    load();
    // Coming back to the tab picks up reviews that `git pull` just brought in.
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, [reload]);

  const setMe = useCallback((slug: string) => {
    setMeState(slug);
    try { localStorage.setItem(ME, slug); } catch { /* private window: asked again next time */ }
  }, []);

  /** Saves run one after another, so quick clicks reach the file in the order they were made. */
  const save = useCallback(<T,>(work: () => Promise<T>): Promise<T> => {
    saves.current += 1; waiting.current += 1; setPending(waiting.current);
    const run = queue.current.then(work);
    queue.current = run.catch(() => {});
    return run.finally(() => { waiting.current -= 1; setPending(waiting.current); });
  }, []);

  const send = useCallback((slug: string, id: string, entry: SiteReview) => {
    const key = `${slug}/${id}`;
    unsent.current.delete(key);
    save(() => call(`${API}/${slug}/sites/${encodeURIComponent(id)}`, 'PUT', entry)).then(
      () => { if (!unsent.current.size) setError(null); },
      (e: Error) => {
        if (!(e instanceof NotRunning)) {
          setError(`${id} was not saved. ${e.message}`);
          reload().catch(() => {});
          return;
        }
        unsent.current.set(key, { slug, id, entry });
        const n = unsent.current.size;
        setError(`${n} ${n === 1 ? 'site is' : 'sites are'} not saved, because GeoExplore has stopped. Keep this page open, start it again with "npm run dev", then click Save.`);
      },
    );
  }, [save, reload]);

  const saveSite = useCallback((slug: string, id: string, change: Partial<SiteReview>) => {
    const review = latest.current.find((r) => r.slug === slug);
    if (!review) return;
    const entry: SiteReview = { ...siteOf(review, id), ...change, updated: new Date().toISOString() };
    replace({ ...review, sites: { ...review.sites, [id]: entry } });
    send(slug, id, entry);
  }, [replace, send]);

  /** Sends everything that is still waiting. Used by the Save button. */
  const retry = useCallback(() => {
    for (const { slug, id, entry } of [...unsent.current.values()]) send(slug, id, entry);
  }, [send]);

  const create = useCallback(async (name: string) => {
    const r = await save(() => call<Review>(API, 'POST', { name }));
    replace(r); setMe(r.slug);
    return r;
  }, [save, replace, setMe]);

  const saveTags = useCallback(async (slug: string, tags: Tag[]) => {
    replace(await save(() => call<Review>(`${API}/${slug}/tags`, 'PUT', { tags })));
  }, [save, replace]);

  return { reviews, problems, error, saving: pending > 0, me, setMe, create, saveSite, saveTags, retry };
}

/* ---------------------------------- downloads ---------------------------------- */

const COLUMNS = [
  'id', 'label', 'tags', 'review_status', 'note', 'reviewer', 'reviewed_on', 'shape', 'belt', 'area_ha', 'lat', 'lon',
  'iron_tag', 'iron_mine', 'iron_mine_km', 'iron_mine_lat', 'iron_mine_lon', 'source_file', 'source_row', 'maps_link',
] as const;

/** Every site once: all Indian outlines, then the iron mines that have no outline. */
export const everySite = (all: MineCollection, iron: MineCollection) =>
  [...all.features, ...iron.features.filter((f) => f.properties.shape === 'point')];

function exportRow(r: Review, m: Mine): Record<(typeof COLUMNS)[number], string | number | null> {
  const s = siteOf(r, m.id), tags = tagsOf(r, m.id);
  return {
    id: m.id, label: labelOf(tags), tags: tags.map((t) => t.name).join('; '), review_status: STATUS[s.status].label.toLowerCase(),
    note: s.note, reviewer: s.updated ? r.name : '', reviewed_on: s.updated.slice(0, 10), shape: m.shape, belt: m.belt,
    area_ha: m.area_ha, lat: m.lat, lon: m.lon, iron_tag: m.iron_tag, iron_mine: m.iron_mine, iron_mine_km: m.iron_mine_km,
    iron_mine_lat: m.iron_mine_lat, iron_mine_lon: m.iron_mine_lon,
    source_file: m.source_file, source_row: m.source_row, maps_link: m.maps_link,
  };
}

const cell = (v: string | number | null) => {
  const s = v === null ? '' : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** A table Excel reads correctly: the byte-order mark keeps accented names intact. */
export function csv<K extends string>(columns: readonly K[], rows: Record<K, string | number | null>[]): string {
  return `\uFEFF${[columns.join(','), ...rows.map((row) => columns.map((c) => cell(row[c])).join(','))].join('\r\n')}\r\n`;
}

const TYPES = { csv: 'text/csv;charset=utf-8', geojson: 'application/geo+json', kml: 'application/vnd.google-earth.kml+xml' };
export function saveFile(name: string, kind: keyof typeof TYPES, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type: TYPES[kind] }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}_${new Date().toLocaleDateString('en-CA')}.${kind}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadReview(r: Review, sites: MineCollection['features'], kind: 'csv' | 'geojson', onlyReviewed: boolean) {
  const picked = sites.filter((f) => !onlyReviewed || siteOf(r, f.properties.id).status === 'reviewed');
  const rows = picked.map((f) => exportRow(r, f.properties));
  saveFile(`${r.slug}_${onlyReviewed ? 'reviewed' : 'all_sites'}`, kind, kind === 'csv' ? csv(COLUMNS, rows)
    : JSON.stringify({ type: 'FeatureCollection', features: picked.map((f, i) => ({ type: 'Feature', properties: rows[i], geometry: f.geometry })) }));
}
