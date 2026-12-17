import { useCallback, useEffect, useRef, useState } from 'react';
import type { Mine, MineCollection } from './data';
import { problemWith, tidy, type Outline, type OutlineDraft, type OutlineFile, type Ring } from './outlineFile';
import { CAN_SAVE, call, csv, labelOf, saveFile, siteOf, tagsOf, type Review } from './reviews';

export type { Outline, OutlineDraft, OutlineFile, Ring } from './outlineFile';

/** Drawn outlines have one colour, which no original outline uses. */
export const OUTLINE_COLOR = '#22d3ee';

/** What the drawing tool opens with. */
export interface EditStart { title: string; mine_id: string | null; made: 'new' | 'copy'; ring: Ring | null; id: string | null }

/** A ring that is ready to save, or what is still wrong with it. */
export function checked(ring: Ring): { ring: Ring; problem: string | null } {
  const t = tidy(ring);
  return { ring: t, problem: problemWith(t) };
}

const API = '/api/outlines';

export function useOutlines() {
  const [files, setFiles] = useState<OutlineFile[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const changes = useRef(0);

  useEffect(() => {
    const load = () => {
      const before = changes.current;
      call<{ files: OutlineFile[]; problems: string[] }>(CAN_SAVE ? API : `${import.meta.env.BASE_URL}outlines.json`).then((got) => {
        // A save that happened meanwhile is newer than this answer.
        if (changes.current === before) { setFiles(got.files); setProblems(got.problems); }
      }, () => { /* the reviews, loaded from the same place, already report it */ });
    };
    load();
    // Coming back to the tab picks up outlines that `git pull` just brought in.
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, []);

  const change = useCallback(async (path: string, method: string, body: unknown) => {
    const { file, saved } = await call<{ file: OutlineFile; saved: Outline | null }>(`${API}/${path}`, method, body);
    changes.current += 1;
    setFiles((all) => [...all.filter((f) => f.slug !== file.slug), file]);
    return saved;
  }, []);

  const save = useCallback((slug: string, id: string | null, draft: OutlineDraft) =>
    change(id ? `${slug}/${encodeURIComponent(id)}` : slug, id ? 'PUT' : 'POST', draft) as Promise<Outline>, [change]);
  const remove = useCallback((slug: string, id: string) => change(`${slug}/${encodeURIComponent(id)}`, 'DELETE', {}), [change]);
  const of = useCallback((slug: string | null) => files.find((f) => f.slug === slug)?.features ?? [], [files]);

  return { problems, of, save, remove };
}

/** The middle of an outline's box, to look at it from. */
export function middle(ring: Ring): { lon: number; lat: number } {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
  return { lon: (Math.min(...xs) + Math.max(...xs)) / 2, lat: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

/* ---------------------------------- downloads ---------------------------------- */

const COLUMNS = [
  'id', 'mine_id', 'label', 'tags', 'reviewer', 'area_ha', 'lat', 'lon', 'sentinel_id', 'sentinel_date', 'photo_date', 'drawn_on', 'made',
  'iron_mine', 'note', 'created', 'updated',
] as const;
const xml = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function downloadOutlines(review: Review, outlines: Outline[], sites: MineCollection['features'], kind: 'csv' | 'geojson' | 'kml') {
  const mines = new Map<string, Mine>(sites.map((f) => [f.properties.id, f.properties]));
  const rows = outlines.map(({ properties: p, geometry }) => {
    const site = p.mine_id ?? p.id, tags = tagsOf(review, site), at = middle(geometry.coordinates[0]);
    const row: Record<(typeof COLUMNS)[number], string | number | null> = {
      id: p.id, mine_id: p.mine_id, label: labelOf(tags), tags: tags.map((t) => t.name).join('; '), reviewer: review.name, area_ha: p.area_ha,
      lat: Math.round(at.lat * 1e6) / 1e6, lon: Math.round(at.lon * 1e6) / 1e6, sentinel_id: p.sentinel_id, sentinel_date: p.sentinel_date,
      photo_date: p.photo_date, drawn_on: p.drawn_on, made: p.made, iron_mine: (p.mine_id && mines.get(p.mine_id)?.iron_mine) || null,
      note: siteOf(review, site).note, created: p.created, updated: p.updated,
    };
    return { row, geometry };
  });
  const points = (g: Outline['geometry'], a: string, b: string) => g.coordinates[0].map((c) => c.join(a)).join(b);
  const body = kind === 'geojson'
    ? JSON.stringify({ type: 'FeatureCollection', features: rows.map((r) => ({ type: 'Feature', properties: r.row, geometry: r.geometry })) })
    : kind === 'csv'
      // The outline itself is the last column, as text that QGIS and Python can read.
      ? csv([...COLUMNS, 'outline_wkt'], rows.map((r) => ({ ...r.row, outline_wkt: `POLYGON ((${points(r.geometry, ' ', ', ')}))` })))
      : `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xml(review.name)}'s mine outlines</name>
<Style id="o"><LineStyle><color>ffeed322</color><width>2</width></LineStyle><PolyStyle><color>33eed322</color></PolyStyle></Style>
${rows.map((r) => `<Placemark><name>${xml(r.row.id)}</name><styleUrl>#o</styleUrl><ExtendedData>${COLUMNS.map((c) => `<Data name="${c}"><value>${xml(r.row[c])}</value></Data>`).join('')}</ExtendedData><Polygon><outerBoundaryIs><LinearRing><coordinates>${points(r.geometry, ',', ' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`).join('\n')}
</Document></kml>\n`;
  saveFile(`${review.slug}_outlines`, kind, body);
}
