/* The pixel version of an outline: the 10 m Sentinel-2 squares whose middle lies inside it. This is
   exactly the label the model learns from (training rasterizes outlines with the same rule).
   Sentinel-2 squares sit on a 10 m grid in the UTM zone of the image, so the grid lines are at whole
   multiples of 10 m there. */
import proj4 from 'proj4';

type Point = [number, number];
const SIZE = 10;

/** The UTM zone Sentinel-2 uses for a place, as an EPSG number, unless the image says otherwise. */
export const zoneOf = (lon: number, lat: number) => (lat < 0 ? 32700 : 32600) + Math.min(60, Math.floor((lon + 180) / 6) + 1);
export const validZone = (epsg: unknown): epsg is number =>
  typeof epsg === 'number' && Number.isInteger(epsg) && ((epsg > 32600 && epsg <= 32660) || (epsg > 32700 && epsg <= 32760));
const utm = (epsg: number) => `+proj=utm +zone=${epsg % 100}${epsg > 32700 ? ' +south' : ''} +datum=WGS84 +units=m +no_defs`;

export interface Pixels {
  epsg: number;
  squares: number;
  /** GeoJSON MultiPolygon coordinates, along the edges of the squares. */
  polygons: Point[][][];
}

/** Which squares count as mine: the ones whose middle is inside the ring, found row by row. */
function fill(ring: Point[]): Map<number, number[]> {
  const rows = new Map<number, number[]>();
  const ys = ring.map((p) => p[1]);
  for (let j = Math.floor(Math.min(...ys) / SIZE); j <= Math.floor(Math.max(...ys) / SIZE); j++) {
    const y = (j + 0.5) * SIZE, xs: number[] = [];
    for (let k = 1; k < ring.length; k++) {
      const [a, b] = [ring[k - 1], ring[k]];
      if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
    }
    xs.sort((p, q) => p - q);
    const cells: number[] = [];
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let i = Math.ceil(xs[k] / SIZE - 0.5); (i + 0.5) * SIZE < xs[k + 1]; i++) cells.push(i);
    }
    if (cells.length) rows.set(j, cells);
  }
  return rows;
}

const area = (r: Point[]) => r.reduce((s, p, k) => (k ? s + (r[k - 1][0] * p[1] - p[0] * r[k - 1][1]) : s), 0) / 2;
function inside(p: Point, r: Point[]) {
  let yes = false;
  for (let k = 1; k < r.length; k++) {
    const [a, b] = [r[k - 1], r[k]];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + ((p[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) yes = !yes;
  }
  return yes;
}

/** Walks around the filled squares, so the result follows their edges: outer rings anticlockwise, holes clockwise. */
function trace(rows: Map<number, number[]>): Point[][][] {
  const on = new Set<string>();
  for (const [j, cells] of rows) for (const i of cells) on.add(`${i},${j}`);
  const has = (i: number, j: number) => on.has(`${i},${j}`);
  // Each side of a square that borders an empty one, with the square on its left.
  const from = new Map<string, Point[]>();
  const add = (a: Point, b: Point) => { const k = a.join(); from.set(k, [...(from.get(k) ?? []), b]); };
  for (const key of on) {
    const [i, j] = key.split(',').map(Number);
    if (!has(i, j - 1)) add([i, j], [i + 1, j]);
    if (!has(i + 1, j)) add([i + 1, j], [i + 1, j + 1]);
    if (!has(i, j + 1)) add([i + 1, j + 1], [i, j + 1]);
    if (!has(i - 1, j)) add([i, j + 1], [i, j]);
  }
  const rings: Point[][] = [];
  for (const [startKey] of from) {
    while (from.get(startKey)?.length) {
      const start = startKey.split(',').map(Number) as Point;
      const ring: Point[] = [start];
      let at = start, dir: Point = [0, 0];
      for (;;) {
        const options = from.get(at.join()) ?? [];
        if (!options.length) break;
        // Where squares touch only at a corner, turn left, so they stay separate (as training treats them).
        const turn = (b: Point) => { const d = [b[0] - at[0], b[1] - at[1]]; return dir[0] * d[1] - dir[1] * d[0]; };
        options.sort((a, b) => turn(b) - turn(a));
        const next = options.shift()!;
        dir = [next[0] - at[0], next[1] - at[1]];
        at = next;
        ring.push(next);
        if (next[0] === start[0] && next[1] === start[1]) break;
      }
      // Corners in the middle of a straight side add nothing.
      const tidy = ring.filter((p, k) => {
        if (k === 0 || k === ring.length - 1) return true;
        const [a, b] = [ring[k - 1], ring[k + 1]];
        return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]);
      });
      rings.push(tidy);
    }
  }
  const outer = rings.filter((r) => area(r) > 0), holes = rings.filter((r) => area(r) < 0);
  const polygons = outer.map((r) => [r]);
  for (const h of holes) {
    // A point just on the filled side of the hole's first side lies inside the polygon that holds it.
    const [a, b] = [h[0], h[1]], d: Point = [b[0] - a[0], b[1] - a[1]];
    const p: Point = [(a[0] + b[0]) / 2 - d[1] * 0.25, (a[1] + b[1]) / 2 + d[0] * 0.25];
    polygons.find((poly) => inside(p, poly[0]))?.push(h);
  }
  return polygons;
}

/** The pixel version of a ring given in longitude and latitude. */
export function pixelsOf(ring: Point[], epsg?: number | null): Pixels {
  const zone = validZone(epsg) ? epsg : zoneOf(ring[0][0], ring[0][1]), def = utm(zone);
  const rows = fill(ring.map((p) => proj4('WGS84', def, p) as Point));
  let squares = 0;
  for (const cells of rows.values()) squares += cells.length;
  const back = (p: Point): Point => { const [lon, lat] = proj4(def, 'WGS84', [p[0] * SIZE, p[1] * SIZE]); return [Math.round(lon * 1e7) / 1e7, Math.round(lat * 1e7) / 1e7]; };
  return { epsg: zone, squares, polygons: trace(rows).map((poly) => poly.map((r) => r.map(back))) };
}
