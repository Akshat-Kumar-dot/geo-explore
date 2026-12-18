import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AttributionControl, FullscreenControl, Map as MLMap, Marker, NavigationControl, Popup, ScaleControl,
  type ExpressionSpecification, type GeoJSONSource, type MapMouseEvent,
} from 'maplibre-gl';
import Background from './Background';
import GemPopup from './GemPopup';
import OutlineEditor from './OutlineEditor';
import { ALL_COLOR, INDIA, TAGS, num, type AppData, type GemMine, type Mine, type MineCollection, type View } from '../lib/data';
import { useImagery, type Place } from '../lib/imagery';
import { OUTLINE_COLOR, PIXEL_COLOR, middle, type EditStart, type Outline, type OutlineDraft } from '../lib/outlines';
import { STATUS, passes, siteColor, siteOf, type Filter, type Review, type Show } from '../lib/reviews';

/** Outlines are smaller than a pixel when zoomed out, so dots stand in for them until here. */
const DOT_MAX_ZOOM = 10.5;
/** Topmost first: an iron mine's dot can be clicked even where it lies on an outline. */
const CLICKABLE = ['points', 'gem', 'drawn-fill', 'dots', 'fill'];
/** From here in, the middle of the screen says which place the images should show. */
const PLACE_ZOOM = 11;

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
const COLOR: ExpressionSpecification = ['get', 'color'];

/** What the map draws: the sites the filter lets through (and the open one), each with its colour. */
function drawn(mines: MineCollection, view: View, review: Review | null, show: Show, filter: Filter, openId: string | null, byStatus: boolean) {
  const shown = review ? mines.features.filter((f) => f.properties.id === openId || passes(review, filter, f.properties)) : mines.features;
  const props = shown.map(({ properties: p }) => ({
    id: p.id, shape: p.shape, iron_mine: p.iron_mine,
    color: review && byStatus ? STATUS[siteOf(review, p.id).status].color : review && show === 'tags' ? siteColor(review, p.id)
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

function bounds(f: MineCollection['features'][number]): [number, number, number, number] {
  const pts = f.geometry.type === 'Point' ? [f.geometry.coordinates] : f.geometry.coordinates[0];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Space the card covers on the right of a wide map. */
const sideRoom = (map: MLMap) => (window.matchMedia('(min-width: 768px)').matches && map.getContainer().clientWidth > 480 ? 376 : 30);

export interface Focus { bbox: [number, number, number, number] }

export default function MineMap({ data, view, review, show, byStatus, filter, selected, focus, gemShown, gemMine, gemFit, outlines, outline, editing, onSelect, onGem, onOutline, onSaveOutline, onEndEdit }: {
  data: AppData; view: View; review: Review | null; show: Show; byStatus: boolean; filter: Filter;
  selected: Mine | null; focus: Focus; gemShown: boolean; gemMine: GemMine | null; gemFit: boolean;
  /** The open reviewer's own outlines, the one whose card is open, and the one being drawn. */
  outlines: Outline[]; outline: Outline | null; editing: EditStart | null;
  onSelect: (id: string | null) => void; onGem: (id: string | null) => void; onOutline: (id: string) => void;
  onSaveOutline: (draft: OutlineDraft) => Promise<void>; onEndEdit: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MLMap | null>(null);
  const act = useRef({ onSelect, onGem, onOutline, busy: editing !== null });
  useEffect(() => { act.current = { onSelect, onGem, onOutline, busy: editing !== null }; }, [onSelect, onGem, onOutline, editing]);
  const openId = selected?.id ?? null;

  const [centre, setCentre] = useState<Place | null>(null);
  useEffect(() => {
    if (!map) return;
    const moved = () => {
      const c = map.getCenter();
      // A coarse step, so that small moves do not look the images up again.
      setCentre(map.getZoom() < PLACE_ZOOM ? null : { lon: Math.round(c.lng * 20) / 20, lat: Math.round(c.lat * 20) / 20 });
    };
    moved();
    map.on('moveend', moved);
    return () => { map.off('moveend', moved); };
  }, [map]);
  const place = useMemo(() => (selected ? { lon: selected.lon, lat: selected.lat } : outline ? middle(outline.geometry.coordinates[0]) : centre), [selected, outline, centre]);
  const imagery = useImagery(map, place, editing !== null);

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
            attribution: '© Esri, Maxar, Earthstar Geographics | Contains modified Copernicus Sentinel data | Maus et al. 2022 | GEM',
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
      m.addSource('gem', { type: 'geojson', data: EMPTY });
      m.addSource('drawn', { type: 'geojson', data: EMPTY });
      m.addLayer({ id: 'fill', type: 'fill', source: 'mines', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': COLOR, 'fill-opacity': 0.16 } });
      // A dark casing keeps the outline visible on pale, bare ground.
      m.addLayer({ id: 'casing', type: 'line', source: 'mines', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'line-color': '#101820', 'line-opacity': 0.6, 'line-width': 4 } });
      m.addLayer({ id: 'line', type: 'line', source: 'mines', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'line-color': COLOR, 'line-width': 2 } });
      m.addLayer({ id: 'selected', type: 'line', source: 'mines', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': '#ffffff', 'line-width': 3.5 } });
      m.addLayer({ id: 'drawn-pixels', type: 'fill', source: 'drawn', filter: ['==', ['get', 'kind'], 'pixels'], paint: { 'fill-color': PIXEL_COLOR, 'fill-opacity': 0.3 } });
      m.addLayer({ id: 'drawn-fill', type: 'fill', source: 'drawn', filter: ['==', ['get', 'kind'], 'outline'], paint: { 'fill-color': OUTLINE_COLOR, 'fill-opacity': 0.01 } });
      m.addLayer({ id: 'drawn-casing', type: 'line', source: 'drawn', filter: ['==', ['get', 'kind'], 'outline'], paint: { 'line-color': '#101820', 'line-opacity': 0.6, 'line-width': 4.5 } });
      m.addLayer({ id: 'drawn-line', type: 'line', source: 'drawn', filter: ['==', ['get', 'kind'], 'outline'], paint: { 'line-color': OUTLINE_COLOR, 'line-width': 2.5 } });
      m.addLayer({
        id: 'dots', type: 'circle', source: 'dots', maxzoom: DOT_MAX_ZOOM,
        paint: { 'circle-color': COLOR, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2.6, 10, 5.5], 'circle-stroke-color': '#101820', 'circle-stroke-width': 1 },
      });
      // GEM iron mines: solid where the location is exact, hollow where it is approximate.
      m.addLayer({
        id: 'gem', type: 'circle', source: 'gem',
        paint: {
          'circle-color': ['match', ['get', 'location'], 'exact', '#e11d8f', '#ffffff'],
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2.8, 10, 5, 14, 7],
          'circle-stroke-color': ['match', ['get', 'location'], 'exact', '#ffffff', '#e11d8f'], 'circle-stroke-width': 1.8,
        },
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
      const found = layers.length ? m.queryRenderedFeatures([[e.point.x - 3, e.point.y - 3], [e.point.x + 3, e.point.y + 3]], { layers }) : [];
      return layers.map((id) => found.find((f) => f.layer.id === id)).find(Boolean);
    };
    m.on('mousemove', (e) => {
      if (act.current.busy) { tip.remove(); return; }
      const f = hit(e);
      m.getCanvas().style.cursor = f ? 'pointer' : '';
      if (f) tip.setLngLat(e.lngLat).setText(String(f.layer.id === 'gem' ? f.properties.name : f.properties.shape === 'point' ? f.properties.iron_mine : f.properties.id)).addTo(m);
      else tip.remove();
    });
    m.on('mouseout', () => tip.remove());
    m.on('click', (e) => {
      // While an outline is being drawn, every click belongs to the drawing tool.
      if (act.current.busy) return;
      const f = hit(e);
      const id = (f?.properties.id as string | undefined) ?? null;
      if (f?.layer.id === 'gem') act.current.onGem(id);
      else if (f?.layer.id === 'drawn-fill') act.current.onOutline(id!);
      else { act.current.onGem(null); act.current.onSelect(id); }
    });
    return () => { setMap(null); m.remove(); };
  }, []);

  useEffect(() => {
    if (!map) return;
    const { shapes, dots } = drawn(data[view], view, review, show, filter, openId, byStatus);
    map.getSource<GeoJSONSource>('mines')?.setData(shapes);
    map.getSource<GeoJSONSource>('dots')?.setData(dots);
  }, [map, data, view, review, show, filter, openId, byStatus]);

  useEffect(() => {
    map?.getSource<GeoJSONSource>('gem')?.setData(gemShown ? data.gem : EMPTY);
  }, [map, data, gemShown]);

  const editedId = editing?.id ?? null;
  useEffect(() => {
    const kept = outlines.filter((o) => o.properties.id !== editedId);
    // Each saved outline with its pixel version underneath.
    map?.getSource<GeoJSONSource>('drawn')?.setData({ type: 'FeatureCollection', features: kept.flatMap((o): GeoJSON.Feature[] => [
      { type: 'Feature', properties: { id: o.properties.id, kind: 'pixels' }, geometry: o.pixels },
      { type: 'Feature', properties: { ...o.properties, kind: 'outline' }, geometry: o.geometry },
    ]) });
  }, [map, outlines, editedId]);

  // While drawing, the original outline stays as a thin line to compare with.
  useEffect(() => {
    if (!map) return;
    map.setPaintProperty('selected', 'line-width', editing ? 1.2 : 3.5);
    map.setPaintProperty('selected', 'line-dasharray', editing ? [4, 3] : undefined);
    for (const id of ['casing', 'line']) map.setPaintProperty(id, 'line-opacity', editing ? 0.25 : id === 'casing' ? 0.6 : 1);
  }, [map, editing]);

  // "Show on map" from a card: bring the outline and the iron mine into view together.
  useEffect(() => {
    if (!map || !gemFit || !gemMine || !selected) return;
    const [x0, y0, x1, y1] = bounds(data[view].features[selected.row - 2]);
    map.fitBounds([Math.min(x0, gemMine.lon), Math.min(y0, gemMine.lat), Math.max(x1, gemMine.lon), Math.max(y1, gemMine.lat)], {
      // The popup opens above the mine, so leave it some room at the top.
      padding: { top: Math.min(230, map.getContainer().clientHeight * 0.4), bottom: 40, left: 40, right: sideRoom(map) }, maxZoom: 15, duration: 800,
    });
  }, [map, data, view, gemFit, gemMine, selected]);

  useEffect(() => {
    if (!map) return;
    if (!act.current.busy) { map.fitBounds(focus.bbox, { padding: 40, maxZoom: 16, duration: 700 }); return; }
    // Opening the drawing tool makes the map bigger on narrow screens, so measure it again first. The tool covers the top.
    const t = setTimeout(() => {
      map.resize();
      const small = map.getContainer().clientWidth < 640;
      map.fitBounds(focus.bbox, { padding: { top: small ? 250 : 150, bottom: 110, left: 30, right: 60 }, maxZoom: 16, duration: 700 });
    }, 0);
    return () => clearTimeout(t);
  }, [map, focus]);

  useEffect(() => {
    if (!map) return;
    map.setFilter('selected', ['==', ['get', 'id'], selected?.id ?? '']);
    // No tint over the open site: its colours are what the reviewer is judging. It must stay clickable, so not 0.
    map.setPaintProperty('fill', 'fill-opacity', ['case', ['==', ['get', 'id'], selected?.id ?? ''], 0.01, 0.16]);
    if (!selected) return;
    const feature = data[view].features[selected.row - 2];
    // Leave room for the card, which covers the right side on wide screens.
    map.fitBounds(bounds(feature), { padding: { top: 40, bottom: 40, left: 30, right: sideRoom(map) }, maxZoom: 15, duration: 800 });
  }, [map, data, view, selected]);

  useEffect(() => {
    // The dot and popup of the GEM layer say the same thing, so the label steps aside for them.
    if (!map || !selected || selected.shape === 'point' || selected.iron_tag === 'none' || gemShown) return;
    const el = document.createElement('div');
    el.className = 'flex flex-col items-center pointer-events-none';
    const dot = document.createElement('span');
    dot.className = 'w-3 h-3 rounded-full border-2 border-white bg-[#101820] shadow-float';
    const name = document.createElement('span');
    name.className = 'mt-1 max-w-[190px] rounded bg-[#101820]/85 px-1.5 py-0.5 text-center text-[11px] leading-tight text-white';
    name.textContent = `${selected.iron_mine}${selected.iron_mine_location === 'approximate' ? ` (approximate location, ${num(selected.iron_mine_km, 2)} km away)` : ''}`;
    el.append(dot, name);
    const pin = new Marker({ element: el, anchor: 'top', offset: [0, -6] }).setLngLat([selected.iron_mine_lon, selected.iron_mine_lat]).addTo(map);
    return () => { pin.remove(); };
  }, [map, selected, gemShown]);

  return (
    <>
      <div ref={host} className="absolute inset-0" />
      {map && <Background imagery={imagery} />}
      {map && editing && <OutlineEditor key={editing.id ?? editing.title} map={map} start={editing} imagery={imagery} onSave={onSaveOutline} onClose={onEndEdit} />}
      {map && gemMine && !editing && <GemPopup map={map} mine={gemMine} onClose={() => onGem(null)} />}
    </>
  );
}
