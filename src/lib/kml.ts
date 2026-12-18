/* Reads polygons exported from Google Earth (File > Export as KML file). */
import type { Ring } from './outlineFile';

export interface Imported { name: string; ring: Ring; holes: number }

/** Every polygon in a KML file, as [longitude, latitude] corners. Heights are dropped. */
export function readKml(text: string): Imported[] {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('This is not a KML file. In Google Earth use File, then Export as KML file. KMZ files must be unzipped first.');
  const out: Imported[] = [];
  for (const poly of doc.getElementsByTagNameNS('*', 'Polygon')) {
    const outer = poly.getElementsByTagNameNS('*', 'outerBoundaryIs')[0]?.getElementsByTagNameNS('*', 'coordinates')[0]?.textContent ?? '';
    const ring = outer.trim().split(/\s+/).filter(Boolean).map((t) => t.split(',').map(Number)).filter((p) => p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => [p[0], p[1]] as [number, number]);
    if (ring.length < 3) continue;
    const mark = poly.closest('Placemark');
    const name = mark?.getElementsByTagNameNS('*', 'name')[0]?.textContent?.trim() || `Polygon ${out.length + 1}`;
    out.push({ name, ring, holes: poly.getElementsByTagNameNS('*', 'innerBoundaryIs').length });
  }
  if (!out.length) throw new Error('No polygon was found in this file.');
  return out;
}
