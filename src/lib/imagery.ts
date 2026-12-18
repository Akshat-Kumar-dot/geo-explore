/* Sentinel-2 images and Esri photo dates, fetched straight from their free public services.
   Sentinel-2: Copernicus data in the Earth Search catalogue (Element 84, on AWS). No key is needed. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { fromUrl, type GeoTIFF } from 'geotiff';
import type { ImageSource, Map as MLMap } from 'maplibre-gl';
import proj4 from 'proj4';

const SEARCH = 'https://earth-search.aws.element84.com/v1/search';
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/identify';
export const FIRST_YEAR = 2016;
export const THIS_YEAR = new Date().getFullYear();
/** Below this zoom a 10 m pixel is far smaller than a screen pixel, and the image would be huge. */
export const MIN_ZOOM = 11.5;
const MAX_SIDE = 1500;

export interface Place { lon: number; lat: number }
/** One satellite pass over the place. */
export interface Scene { id: string; date: string; cloud: number; href: string; zone: string; epsg: number }
export type Background = 'photo' | 'sentinel';

export const longDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const utm = (epsg: number) => `+proj=utm +zone=${epsg % 100}${epsg >= 32700 ? ' +south' : ''} +datum=WGS84 +units=m +no_defs`;

async function findScenes({ lon, lat }: Place, year: number, signal: AbortSignal): Promise<Scene[]> {
  const res = await fetch(SEARCH, {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      collections: ['sentinel-2-c1-l2a'], intersects: { type: 'Point', coordinates: [lon, lat] }, limit: 250,
      datetime: `${year}-01-01T00:00:00Z/${year}-12-31T23:59:59Z`, query: { 'eo:cloud_cover': { lt: 60 } },
      fields: { include: ['id', 'properties.datetime', 'properties.eo:cloud_cover', 'properties.proj:epsg', 'assets.visual'], exclude: ['links'] },
    }),
  });
  if (!res.ok) throw new Error(`The Sentinel-2 catalogue answered ${res.status}`);
  interface Item { id: string; properties: { datetime: string; 'eo:cloud_cover': number; 'proj:epsg': number }; assets: { visual: { href: string; 'proj:transform': number[]; 'proj:shape': number[] } } }
  const { features } = await res.json() as { features: Item[] };
  // Image tiles overlap, so one pass can give two images of a place. Keep the one where it is furthest from the edge.
  const best = new Map<string, Scene & { room: number }>();
  for (const { id, properties: p, assets: { visual: v } } of features) {
    const zone = utm(p['proj:epsg']), [x, y] = proj4(zone, [lon, lat]), [dx, , x0, , dy, y0] = v['proj:transform'], [rows, cols] = v['proj:shape'];
    const room = Math.min(x - x0, x0 + dx * cols - x, y0 - y, y - (y0 + dy * rows)), date = p.datetime.slice(0, 10);
    if (room > (best.get(date)?.room ?? 0)) best.set(date, { id, date, cloud: p['eo:cloud_cover'], href: v.href, zone, epsg: p['proj:epsg'], room });
  }
  return [...best.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/** The newest clear pass, or the clearest one if none is clear. */
const pickScene = (scenes: Scene[]) => scenes.find((s) => s.cloud <= 5) ?? [...scenes].sort((a, b) => a.cloud - b.cloud)[0];

/** The day Esri says its photo of a place was taken. */
async function photoDate({ lon, lat }: Place, signal: AbortSignal): Promise<string | null> {
  const d = 0.004;
  const q = new URLSearchParams({
    f: 'json', geometry: `${lon},${lat}`, geometryType: 'esriGeometryPoint', sr: '4326', tolerance: '0', layers: 'top', returnGeometry: 'false',
    mapExtent: [lon - d, lat - d, lon + d, lat + d].join(','), imageDisplay: '600,600,96',
  });
  const got = await (await fetch(`${ESRI}?${q}`, { signal })).json() as { results?: { attributes: Record<string, string> }[] };
  const day = got.results?.map((r) => r.attributes['DATE (YYYYMMDD)']).find((v) => /^\d{8}$/.test(v ?? ''));
  return day ? `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}` : null;
}

type Corner = [number, number];
type Corners = [Corner, Corner, Corner, Corner];
interface CutOut { url: string; corners: Corners; box: [number, number, number, number]; scene: string; step: number; empty: number }

const open = new Map<string, Promise<GeoTIFF>>();
function openImage(href: string) {
  let t = open.get(href);
  if (!t) {
    t = fromUrl(href);
    t.catch(() => open.delete(href));
    open.set(href, t);
  }
  return t;
}

/** Reads the part of an image that covers a box, without moving a single pixel: only the four corners are turned into longitude and latitude. */
async function cutOut(scene: Scene, [w, s, e, n]: [number, number, number, number], signal: AbortSignal): Promise<CutOut | null> {
  const tiff = await openImage(scene.href), full = await tiff.getImage(0);
  const [x0, y0] = full.getOrigin(), [dx, dy] = full.getResolution(), W = full.getWidth(), H = full.getHeight();
  const edge = [0, 0.25, 0.5, 0.75, 1].flatMap((t) => [[w + (e - w) * t, s], [w + (e - w) * t, n], [w, s + (n - s) * t], [e, s + (n - s) * t]]);
  const cols = edge.map((p) => (proj4(scene.zone, p)[0] - x0) / dx), rows = edge.map((p) => (proj4(scene.zone, p)[1] - y0) / dy);
  const span = [Math.max(0, Math.min(...cols)), Math.max(0, Math.min(...rows)), Math.min(W, Math.max(...cols)), Math.min(H, Math.max(...rows))];
  if (span[2] - span[0] < 1 || span[3] - span[1] < 1) return null;

  // Far out, a smaller copy stored in the same file is enough.
  let level = 0, step = 1, image = full;
  const count = await tiff.getImageCount();
  while (Math.max(span[2] - span[0], span[3] - span[1]) / step > MAX_SIDE && level + 1 < count) {
    const next = await tiff.getImage(level + 1);
    if (next.getWidth() >= image.getWidth()) break;
    level += 1; image = next; step = Math.round(W / next.getWidth());
  }
  const win = [Math.floor(span[0] / step), Math.floor(span[1] / step), Math.min(image.getWidth(), Math.ceil(span[2] / step)), Math.min(image.getHeight(), Math.ceil(span[3] / step))];
  const px = await image.readRasters({ window: win, interleave: true, samples: [0, 1, 2], signal }) as unknown as Uint8Array;
  const cw = win[2] - win[0], ch = win[3] - win[1];

  // Iron mines are dark, so stretch the brightness. All three colours get the same stretch, which keeps the hue.
  const seen = new Uint32Array(256);
  let filled = 0;
  for (let i = 0; i < px.length; i += 3) if (px[i] || px[i + 1] || px[i + 2]) { filled += 1; seen[px[i]] += 1; seen[px[i + 1]] += 1; seen[px[i + 2]] += 1; }
  const at = (share: number) => { let left = share * filled * 3, v = 0; while (v < 255 && (left -= seen[v]) > 0) v += 1; return v; };
  const lo = at(0.005), hi = Math.max(lo + 20, at(0.995));
  const tone = Uint8ClampedArray.from({ length: 256 }, (_, v) => 255 * Math.min(1, Math.max(0, (v - lo) / (hi - lo))) ** 0.8);
  const out = new ImageData(cw, ch);
  for (let i = 0, j = 0; i < px.length; i += 3, j += 4) {
    out.data[j] = tone[px[i]]; out.data[j + 1] = tone[px[i + 1]]; out.data[j + 2] = tone[px[i + 2]];
    out.data[j + 3] = px[i] || px[i + 1] || px[i + 2] ? 255 : 0;
  }
  const canvas = new OffscreenCanvas(cw, ch);
  canvas.getContext('2d')!.putImageData(out, 0, 0);
  const url = URL.createObjectURL(await canvas.convertToBlob());

  const corner = (c: number, r: number) => proj4(scene.zone, 'WGS84', [x0 + c * step * dx, y0 + r * step * dy]) as Corner;
  return {
    url, corners: [corner(win[0], win[1]), corner(win[2], win[1]), corner(win[2], win[3]), corner(win[0], win[3])],
    box: [w, s, e, n], scene: scene.id, step, empty: 1 - filled / (cw * ch),
  };
}

const CLEAR: Corners = [[0, 0.001], [0.001, 0.001], [0.001, 0], [0, 0]];
const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

export interface Imagery {
  background: Background; setBackground: (b: Background) => void;
  year: number; setYear: (y: number) => void;
  scenes: Scene[]; scene: Scene | null; setDate: (date: string) => void;
  /** True once the chosen Sentinel-2 image is on the screen and covers all of it. */
  shown: boolean; loading: boolean;
  /** True once the passes over the place have been looked up. */
  searched: boolean; tooFar: boolean; message: string | null; failed: boolean; retry: () => void;
  photo: string | null;
}

/** Which background the map shows, and the Sentinel-2 passes over a place. `ask` looks them up even while the photo is showing. */
export function useImagery(map: MLMap | null, place: Place | null, ask: boolean): Imagery {
  const [background, setBackground] = useState<Background>('photo');
  const [year, setYear] = useState(THIS_YEAR);
  const [date, setDate] = useState<string | null>(null);
  const [found, setFound] = useState<{ key: string; scenes: Scene[]; error: string | null } | null>(null);
  const [photo, setPhoto] = useState<{ key: string; date: string | null } | null>(null);
  const [cut, setCut] = useState<CutOut | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [view, setView] = useState({ zoom: 0, n: 0 });
  const [again, setAgain] = useState(0);
  const current = useRef<CutOut | null>(null);

  const spot = place && `${place.lon.toFixed(3)},${place.lat.toFixed(3)}`;
  const wanted = spot && (ask || background === 'sentinel') ? `${spot},${year}` : null;

  useEffect(() => {
    if (!spot) return;
    const stop = new AbortController(), [lon, lat] = spot.split(',').map(Number);
    photoDate({ lon, lat }, stop.signal).then((d) => setPhoto({ key: spot, date: d }), () => { if (!stop.signal.aborted) setPhoto({ key: spot, date: null }); });
    return () => stop.abort();
  }, [spot]);

  useEffect(() => {
    if (!wanted) return;
    const stop = new AbortController(), [lon, lat, y] = wanted.split(',').map(Number);
    findScenes({ lon, lat }, y, stop.signal).then(
      (scenes) => setFound({ key: wanted, scenes, error: null }),
      (e: Error) => { if (!stop.signal.aborted) setFound({ key: wanted, scenes: [], error: `Sentinel-2 could not be reached. ${e.message}` }); },
    );
    return () => stop.abort();
  }, [wanted, again]);

  const ready = found !== null && found.key === wanted;
  const scenes = ready ? found.scenes : [];
  // The same date is kept from mine to mine as long as the satellite passed there on that day.
  const scene = scenes.find((s) => s.date === date) ?? pickScene(scenes) ?? null;

  useEffect(() => {
    if (!map) return;
    const moved = () => setView((v) => ({ zoom: map.getZoom(), n: v.n + 1 }));
    moved();
    map.on('moveend', moved);
    return () => { map.off('moveend', moved); };
  }, [map]);

  const tooFar = view.zoom < MIN_ZOOM;
  const active = background === 'sentinel' && scene !== null && !tooFar;

  useEffect(() => {
    if (!map || !active || !scene) return;
    const b = map.getBounds(), [w, s, e, n] = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
    const had = current.current;
    // Keep the image while it still covers the screen in enough detail.
    if (had && had.scene === scene.id && had.box[0] <= w && had.box[1] <= s && had.box[2] >= e && had.box[3] >= n && (had.step === 1 || (e - w) > (had.box[2] - had.box[0]) / 2)) return;
    const stop = new AbortController(), mx = (e - w) * 0.2, my = (n - s) * 0.2;
    setBusy(true); setProblem(null);
    cutOut(scene, [w - mx, s - my, e + mx, n + my], stop.signal).then((c) => {
      if (stop.signal.aborted) { if (c) URL.revokeObjectURL(c.url); return; }
      setBusy(false);
      if (!c) { setProblem('This image does not reach here. Pick another date.'); return; }
      if (!map.getSource('sentinel')) {
        map.addSource('sentinel', { type: 'image', url: PIXEL, coordinates: CLEAR });
        // Under the outlines, with sharp pixels: what you see is what the model gets.
        map.addLayer({ id: 'sentinel', type: 'raster', source: 'sentinel', paint: { 'raster-resampling': 'nearest', 'raster-fade-duration': 0 } }, 'fill');
      }
      map.getSource<ImageSource>('sentinel')!.updateImage({ url: c.url, coordinates: c.corners });
      if (had) setTimeout(() => URL.revokeObjectURL(had.url), 2000);
      current.current = c; setCut(c);
    }, (err: Error) => {
      if (stop.signal.aborted) return;
      setBusy(false); setProblem(`The image could not be loaded. ${err.message}`);
    });
    return () => stop.abort();
  }, [map, active, scene?.id, view.n, again]); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = active && cut !== null && cut.scene === scene?.id;
  useEffect(() => {
    if (map?.getLayer('sentinel')) map.setLayoutProperty('sentinel', 'visibility', visible ? 'visible' : 'none');
  }, [map, visible, cut]);

  const retry = useCallback(() => { setProblem(null); setAgain((n) => n + 1); }, []);
  const searching = wanted !== null && !ready;
  const failed = Boolean(found?.error && ready) || problem !== null;
  const message = background !== 'sentinel' ? null
    : !place ? 'Zoom in or open a mine to see Sentinel-2.'
      : tooFar ? 'Zoom in to see Sentinel-2.'
        : searching ? 'Looking for images…'
          : found?.error ?? problem
            ?? (!scene ? `No clear image in ${year}. Pick another year.`
              : busy ? 'Loading the image…'
                : visible && cut.empty > 0.02 ? 'Part of the screen is outside this image.' : null);

  return {
    background, setBackground, year, setYear, scenes, scene, setDate, shown: visible && !busy, searched: ready && wanted !== null, loading: searching || (busy && active), tooFar, message, failed, retry,
    photo: photo !== null && photo.key === spot ? photo.date : null,
  };
}
