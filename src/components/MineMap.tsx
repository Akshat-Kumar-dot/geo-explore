import { useEffect, useRef, useState } from 'react';
import {
  AttributionControl, FullscreenControl, Map as MLMap, Marker, NavigationControl, Popup, ScaleControl,
  type ExpressionSpecification, type GeoJSONSource, type MapMouseEvent,
} from 'maplibre-gl';
import { ALL_COLOR, INDIA, TAGS, num, type AppData, type Mine, type MineCollection, type View } from '../lib/data';
import { passes, siteColor, type Filter, type Review, type Show } from '../lib/reviews';

/** Outlines are smaller than a pixel when zoomed out, so dots stand in for them until here. */
const DOT_MAX_ZOOM = 10.5;
const CLICKABLE = ['dots', 'fill', 'points'];

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
const COLOR: ExpressionSpecification = ['get', 'color'];

/** What the map draws: the sites the filter lets through (and the open one), each with its colour. */
function drawn(mines: MineCollection, view: View, review: Review | null, show: Show, filter: Filter, openId: string | null) {
  const shown = review ? mines.features.filter((f) => f.properties.id === openId || passes(review, filter, f.properties)) : mines.features;
  const props = shown.map(({ properties: p }) => ({
    id: p.id, shape: p.shape, iron_mine: p.iron_mine,
    color: review && show === 'tags' ? siteColor(review, p.id)
      : !review && p.shape === 'outline' && view === 'all' ? ALL_COLOR : TAGS[p.iron_tag].color,
  }));
  const make = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({ type: 'FeatureCollection', features });
  return {
    shapes: make(shown.map((f, i) => ({ type: 'Feature', properties: props[i], geometry: f.geometry }))),
    dots: make(shown.flatMap((f, i) => (f.properties.shape === 'outline' ? [{
      type: 'Feature' as const, properties: props[i], geometry: { type: 'Point' as const, coordinates: [f.properties.lon, f.properties.lat] },
    }] : []))),
  };
}

/** The matched iron mine's own location, read from its GEM source row. */
function mineLocation(mine: Mine, data: AppData): [number, number] | null {
  if (mine.shape === 'point' || mine.iron_mine_dataset !== 'GEM') return null;
  const [lat, lon] = String(data.sources.gem.rows[mine.iron_mine_id]?.values.Coordinates ?? '').split(',').map(Number);
  return Number.isFinite(lat) && Number.isFinite(lon) ? [lon, lat] : null;
}

function bounds(f: MineCollection['features'][number]): [number, number, number, number] {
  const pts = f.geometry.type === 'Point' ? [f.geometry.coordinates] : f.geometry.coordinates[0];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export interface Focus { bbox: [number, number, number, number] }

export default function MineMap({ data, view, review, show, filter, selected, focus, onSelect }: {
  data: AppData; view: View; review: Review | null; show: Show; filter: Filter;
  selected: Mine | null; focus: Focus; onSelect: (id: string | null) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MLMap | null>(null);
  const select = useRef(onSelect);
  useEffect(() => { select.current = onSelect; }, [onSelect]);
  const openId = selected?.id ?? null;

  useEffect(() => {
    if (!host.current) return;
    const m = new MLMap({
      container: host.current,
      style: {
        version: 8,
        sources: {
          imagery: {
            type: 'raster', tileSize: 256, maxzoom: 17,
            tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
            attribution: '© Esri, Maxar, Earthstar Geographics | Maus et al. 2022 | GEM',
          },
        },
        layers: [{ id: 'imagery', type: 'raster', source: 'imagery' }],
      },
      bounds: INDIA, fitBoundsOptions: { padding: 24 }, minZoom: 3, maxZoom: 18, dragRotate: false, attributionControl: false,
    });
    m.touchZoomRotate.disableRotation();
    m.addControl(new AttributionControl({ compact: true }), 'bottom-right');
    m.addControl(new ScaleControl({ maxWidth: 130 }), 'bottom-left');
    m.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');
    m.addControl(new FullscreenControl(), 'bottom-right');
    if (import.meta.env.DEV) (window as unknown as { __map?: MLMap }).__map = m;

    m.on('load', () => {
      m.addSource('mines', { type: 'geojson', data: EMPTY });
      m.addSource('dots', { type: 'geojson', data: EMPTY });
      m.addLayer({ id: 'fill', type: 'fill', source: 'mines', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': COLOR, 'fill-opacity': 0.16 } });
      // A dark casing keeps the outline visible on pale, bare ground.
      m.addLayer({ id: 'casing', type: 'line', source: 'mines', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'line-color': '#101820', 'line-opacity': 0.6, 'line-width': 4 } });
      m.addLayer({ id: 'line', type: 'line', source: 'mines', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'line-color': COLOR, 'line-width': 2 } });
      m.addLayer({ id: 'selected', type: 'line', source: 'mines', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': '#ffffff', 'line-width': 3.5 } });
      m.addLayer({
        id: 'dots', type: 'circle', source: 'dots', maxzoom: DOT_MAX_ZOOM,
        paint: { 'circle-color': COLOR, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2.6, 10, 5.5], 'circle-stroke-color': '#101820', 'circle-stroke-width': 1 },
      });
      m.addLayer({
        id: 'points', type: 'circle', source: 'mines', filter: ['==', ['geometry-type'], 'Point'],
        paint: { 'circle-color': COLOR, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 3.4, 12, 8], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.6 },
      });
      setMap(m);
    });

    const tip = new Popup({ closeButton: false, closeOnClick: false, offset: 12, className: 'mine-tip' });
    const hit = (e: MapMouseEvent) => {
      const layers = CLICKABLE.filter((id) => m.getLayer(id));
      return layers.length ? m.queryRenderedFeatures([[e.point.x - 3, e.point.y - 3], [e.point.x + 3, e.point.y + 3]], { layers })[0] : undefined;
    };
    m.on('mousemove', (e) => {
      const f = hit(e);
      m.getCanvas().style.cursor = f ? 'pointer' : '';
      if (f) tip.setLngLat(e.lngLat).setText(String(f.properties.shape === 'point' ? f.properties.iron_mine : f.properties.id)).addTo(m);
      else tip.remove();
    });
    m.on('mouseout', () => tip.remove());
    m.on('click', (e) => select.current((hit(e)?.properties.id as string | undefined) ?? null));
    return () => { setMap(null); m.remove(); };
  }, []);

  useEffect(() => {
    if (!map) return;
    const { shapes, dots } = drawn(data[view], view, review, show, filter, openId);
    map.getSource<GeoJSONSource>('mines')?.setData(shapes);
    map.getSource<GeoJSONSource>('dots')?.setData(dots);
  }, [map, data, view, review, show, filter, openId]);

  useEffect(() => {
    map?.fitBounds(focus.bbox, { padding: 40, duration: 700 });
  }, [map, focus]);

  useEffect(() => {
    if (!map) return;
    map.setFilter('selected', ['==', ['get', 'id'], selected?.id ?? '']);
    // No tint over the open site: its colours are what the reviewer is judging. It must stay clickable, so not 0.
    map.setPaintProperty('fill', 'fill-opacity', ['case', ['==', ['get', 'id'], selected?.id ?? ''], 0.01, 0.16]);
    if (!selected) return;
    const feature = data[view].features[selected.row - 2];
    // Leave room for the card, which covers the right side on wide screens.
    const { clientWidth: width } = map.getContainer();
    const right = window.matchMedia('(min-width: 768px)').matches && width > 480 ? 376 : 30;
    map.fitBounds(bounds(feature), { padding: { top: 40, bottom: 40, left: 30, right }, maxZoom: 15, duration: 800 });

    const at = mineLocation(selected, data);
    if (!at || selected.iron_tag === 'none') return;
    const el = document.createElement('div');
    el.className = 'flex flex-col items-center pointer-events-none';
    const dot = document.createElement('span');
    dot.className = 'w-3 h-3 rounded-full border-2 border-white bg-[#101820] shadow-float';
    const name = document.createElement('span');
    name.className = 'mt-1 max-w-[190px] rounded bg-[#101820]/85 px-1.5 py-0.5 text-center text-[11px] leading-tight text-white';
    name.textContent = `${selected.iron_mine}${selected.iron_mine_location === 'approximate' ? ` (approximate location, ${num(selected.iron_mine_km, 2)} km away)` : ''}`;
    el.append(dot, name);
    const pin = new Marker({ element: el, anchor: 'top', offset: [0, -6] }).setLngLat(at).addTo(map);
    return () => { pin.remove(); };
  }, [map, data, view, selected]);

  return <div ref={host} className="absolute inset-0" />;
}
