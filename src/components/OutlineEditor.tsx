import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Redo2, Satellite, Undo2, X } from 'lucide-react';
import type { GeoJSONSource, Map as MLMap, MapMouseEvent } from 'maplibre-gl';
import { TerraDraw, TerraDrawModeUndoRedo, TerraDrawPolygonMode, TerraDrawSelectMode } from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import { num } from '../lib/data';
import { longDate, type Imagery } from '../lib/imagery';
import { areaHa } from '../lib/outlineFile';
import { pixelsOf } from '../lib/pixels';
import { OUTLINE_COLOR, PIXEL_COLOR, checked, type EditStart, type OutlineDraft, type Ring } from '../lib/outlines';

const INK = '#101820';
const CORNER = { pointWidth: 5, outline: 2 };
/** Metres on the ground that one screen pixel may cover before corners can no longer be placed on the right 10 m pixel. */
const MAX_STEP = 5;

const stepOf = (map: MLMap) => (78271.517 * Math.cos((map.getCenter().lat * Math.PI) / 180)) / 2 ** map.getZoom();

/** Draws one outline with Terra Draw: click the corners, then drag, add or remove them until it fits. */
export default function OutlineEditor({ map, start, imagery, onSave, onClose }: {
  map: MLMap; start: EditStart; imagery: Imagery; onSave: (draft: OutlineDraft) => Promise<void>; onClose: () => void;
}) {
  const tool = useRef<TerraDraw | null>(null);
  const [shape, setShape] = useState<{ ring: Ring | null; corners: number; done: boolean }>({ ring: start.ring, corners: start.ring ? start.ring.length - 1 : 0, done: start.ring !== null });
  const [steps, setSteps] = useState({ undo: false, redo: false });
  const [at, setAt] = useState<{ lat: number; lon: number } | null>(null);
  const [metres, setMetres] = useState(() => stepOf(map));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  /** The Sentinel-2 image the outline was last compared with, and what it was drawn on. */
  const [seenOn, setSeenOn] = useState<string | null>(null);
  const [drawnOn, setDrawnOn] = useState<OutlineDraft['drawn_on']>('photo');
  const background = useRef(imagery.background);
  const clicks = useRef(0);
  /** Every version of the closed outline, for undo and redo. While it is still open, Terra Draw undoes the clicks. */
  const past = useRef<{ rings: Ring[]; at: number }>({ rings: [], at: -1 });
  useEffect(() => { background.current = imagery.background; }, [imagery.background]);

  const read = useCallback(() => {
    const draw = tool.current;
    if (!draw?.enabled) return;
    const f = draw.getSnapshot().find((x) => x.geometry.type === 'Polygon' && x.properties.mode === 'polygon');
    const done = draw.getMode() === 'select' && Boolean(f);
    const ring = f ? (f.geometry.coordinates as Ring[])[0] : null;
    // While drawing, the shape also follows the mouse, so the clicks are counted instead.
    setShape({ ring, done, corners: done && ring ? ring.length - 1 : clicks.current });
    const { rings, at } = past.current;
    setSteps(done ? { undo: at > 0, redo: at < rings.length - 1 } : { undo: draw.canUndo(), redo: draw.canRedo() });
    setChanged(true); setError(null); setSeenOn(null); setDrawnOn(background.current === 'sentinel' ? 'sentinel-2' : 'photo');
  }, []);

  useEffect(() => {
    const draw = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({ map, coordinatePrecision: 9 }),
      modes: [
        new TerraDrawPolygonMode({
          pointerDistance: 12, showCoordinatePoints: true, keyEvents: { cancel: null, finish: 'Enter' },
          styles: {
            fillColor: OUTLINE_COLOR, fillOpacity: 0.08, outlineColor: OUTLINE_COLOR, outlineWidth: 2.5, closingPointColor: '#ffffff', closingPointWidth: 7,
            closingPointOutlineColor: INK, closingPointOutlineWidth: 2, coordinatePointColor: '#ffffff', coordinatePointWidth: CORNER.pointWidth,
            coordinatePointOutlineColor: INK, coordinatePointOutlineWidth: CORNER.outline,
          },
        }),
        new TerraDrawSelectMode({
          pointerDistance: 16, allowManualDeselection: false, keyEvents: null,
          flags: { polygon: { feature: { draggable: false, coordinates: { draggable: true, midpoints: { draggable: true }, deletable: true } } } },
          styles: {
            selectedPolygonColor: OUTLINE_COLOR, selectedPolygonFillOpacity: 0.04, selectedPolygonOutlineColor: OUTLINE_COLOR, selectedPolygonOutlineWidth: 2.5,
            selectionPointColor: '#ffffff', selectionPointWidth: CORNER.pointWidth, selectionPointOutlineColor: INK, selectionPointOutlineWidth: CORNER.outline,
            midPointColor: OUTLINE_COLOR, midPointWidth: 3.5, midPointOutlineColor: INK, midPointOutlineWidth: 1.5,
          },
        }),
      ],
      undoRedo: { modeLevel: new TerraDrawModeUndoRedo() },
    });
    tool.current = draw;
    draw.start();
    let waiting = 0;
    // Terra Draw is still busy with the click when it reports it, so anything that changes it waits for it to finish.
    const later = (work: () => void) => { waiting = window.setTimeout(() => { if (draw.enabled) work(); }, 0); };
    const drawn = () => draw.getSnapshot().find((x) => x.geometry.type === 'Polygon' && x.properties.mode === 'polygon');
    /** Remembers the outline as it is now, and forgets the versions that were undone. */
    const keep = () => {
      const f = drawn();
      if (!f) return;
      const p = past.current;
      p.rings = [...p.rings.slice(0, p.at + 1), structuredClone((f.geometry.coordinates as Ring[])[0])];
      p.at = p.rings.length - 1;
    };
    const select = () => {
      const f = drawn();
      if (f?.id !== undefined) draw.selectFeature(f.id); else draw.setMode('polygon');
    };
    if (start.ring) {
      const [added] = draw.addFeatures([{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [checked(start.ring).ring] }, properties: { mode: 'polygon' } }]);
      if (added.valid) { select(); keep(); } else later(() => setError(`The outline could not be opened. ${added.reason ?? ''}`));
    } else draw.setMode('polygon');

    draw.on('finish', () => later(() => { if (draw.getMode() === 'polygon') select(); keep(); read(); }));
    draw.on('change', (_ids, type) => { if (type !== 'styling') later(read); });
    draw.on('history', (e) => { clicks.current = e.undoSize; later(read); });

    const move = (e: MapMouseEvent) => setAt({ lat: e.lngLat.lat, lon: e.lngLat.lng });
    const out = () => setAt(null);
    const zoomed = () => setMetres(stepOf(map));
    const leave = (e: BeforeUnloadEvent) => e.preventDefault();
    map.on('mousemove', move); map.on('mouseout', out); map.on('zoomend', zoomed); window.addEventListener('beforeunload', leave);
    map.doubleClickZoom.disable();
    return () => {
      clearTimeout(waiting);
      map.off('mousemove', move); map.off('mouseout', out); map.off('zoomend', zoomed); window.removeEventListener('beforeunload', leave);
      map.doubleClickZoom.enable();
      draw.stop();
      tool.current = null;
    };
  }, [map, start, read]);

  /** One step back (-1) or forward (1). */
  const go = useCallback((by: -1 | 1) => {
    const draw = tool.current;
    if (!draw?.enabled) return;
    if (draw.getMode() === 'polygon') { if (by < 0) draw.undo(); else draw.redo(); return; }
    const p = past.current, ring = p.rings[p.at + by];
    const f = draw.getSnapshot().find((x) => x.geometry.type === 'Polygon' && x.properties.mode === 'polygon');
    if (!ring || f?.id === undefined) return;
    p.at += by;
    draw.updateFeatureGeometry(f.id, { type: 'Polygon', coordinates: [structuredClone(ring)] });
    read();
  }, [read]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (!(e.ctrlKey || e.metaKey) || (key !== 'z' && key !== 'y')) return;
      e.preventDefault();
      go(key === 'y' || e.shiftKey ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const ring = useMemo(() => (shape.done && shape.ring ? checked(shape.ring) : null), [shape]);
  const ready = ring !== null && ring.problem === null;
  const { scene } = imagery;
  // Set while rendering, so the outline counts as compared as soon as it and the image are on the screen together.
  if (ready && imagery.shown && scene && seenOn !== scene.id) setSeenOn(scene.id);
  const compared = scene !== null && seenOn === scene.id;

  // The squares the model will learn as mine, worked out again whenever the outline changes.
  const [showPixels, setShowPixels] = useState(true);
  const epsg = scene?.epsg;
  const px = useMemo(() => (ring && !ring.problem ? pixelsOf(ring.ring, epsg) : null), [ring, epsg]);
  useEffect(() => {
    const data: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: px && showPixels ? [{ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: px.polygons } }] : [] };
    const source = map.getSource<GeoJSONSource>('pixel-preview');
    if (source) source.setData(data);
    else {
      map.addSource('pixel-preview', { type: 'geojson', data });
      map.addLayer({ id: 'pixel-preview', type: 'fill', source: 'pixel-preview', paint: { 'fill-color': PIXEL_COLOR, 'fill-opacity': 0.38 } }, 'fill');
      map.addLayer({ id: 'pixel-preview-line', type: 'line', source: 'pixel-preview', paint: { 'line-color': PIXEL_COLOR, 'line-width': 1 } }, 'fill');
    }
  }, [map, px, showPixels]);
  useEffect(() => () => { for (const id of ['pixel-preview-line', 'pixel-preview']) if (map.getLayer(id)) map.removeLayer(id); if (map.getSource('pixel-preview')) map.removeSource('pixel-preview'); }, [map]);
  const noSentinel = imagery.failed || (imagery.searched && !scene);

  const save = () => {
    if (!ready) return;
    setSaving(true); setError(null);
    onSave({
      ring: ring.ring, mine_id: start.mine_id, made: start.made, drawn_on: start.made === 'google-earth' && !changed ? 'google-earth' : drawnOn,
      pixel_epsg: scene?.epsg ?? null, sentinel_id: compared ? scene.id : null, sentinel_date: compared ? scene.date : null, photo_date: imagery.photo,
    }).catch((e: Error) => { setSaving(false); setError(`Not saved. ${e.message}`); });
  };
  const close = () => { if (!changed || window.confirm('Close without saving? Your changes to this outline will be lost.')) onClose(); };

  const hint = error ?? (ring?.problem || (!shape.done
    ? shape.corners === 0 ? 'Click the first corner on the edge of the mine.'
      : shape.corners < 3 ? 'Click along the edge to add corners.' : 'Click the first corner again, or press Enter, to close the outline.'
    : 'Drag a white corner to move it, drag a blue dot to add one, right-click a corner to remove it.'));

  return (
    <section data-drawing aria-label="Drawing tool" className="absolute z-10 top-3 left-1/2 -translate-x-1/2 w-[min(620px,calc(100%-24px))] rounded-xl bg-surface shadow-float text-[13px]">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <h2 className="flex-1 min-w-[150px] font-semibold text-[14px]">{start.title}</h2>
        <button onClick={() => go(-1)} disabled={!steps.undo} aria-label="Undo" title="Undo (Ctrl+Z)" className="btn !px-2 disabled:opacity-40"><Undo2 size={16} /></button>
        <button onClick={() => go(1)} disabled={!steps.redo} aria-label="Redo" title="Redo (Ctrl+Y)" className="btn !px-2 disabled:opacity-40"><Redo2 size={16} /></button>
        <button onClick={close} className="btn"><X size={15} />Cancel</button>
        {ready && !compared && !noSentinel && !imagery.shown ? (
          <button onClick={() => imagery.setBackground('sentinel')} disabled={imagery.background === 'sentinel'} className="btn !bg-ink !text-surface !border-ink disabled:opacity-60">
            <Satellite size={15} />{imagery.background === 'sentinel' ? 'Loading Sentinel-2…' : 'Check on Sentinel-2'}
          </button>
        ) : (
          <button onClick={save} disabled={!ready || saving} className="btn !bg-ink !text-surface !border-ink disabled:opacity-50"><Check size={15} />{saving ? 'Saving…' : 'Save outline'}</button>
        )}
      </div>
      {metres > MAX_STEP && <p className="mx-3 mb-2 rounded-lg bg-mark px-2.5 py-1.5">Zoom in for an exact outline. One screen pixel covers {num(metres, 0)} m here.</p>}
      <p role="status" className={`px-3 pb-2 ${error || ring?.problem ? 'font-medium' : 'text-muted'}`}>{hint}</p>
      <dl className="flex flex-wrap gap-x-5 gap-y-0.5 px-3 py-1.5 border-t border-line text-[12px] text-muted num">
        <div><dt className="inline">Corners: </dt><dd className="inline text-ink">{shape.corners}</dd></div>
        {ready && <div><dt className="inline">Area: </dt><dd className="inline text-ink">{num(areaHa(ring.ring), 2)} ha</dd></div>}
        {px && (
          <div className="flex items-center gap-1.5">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={showPixels} onChange={(e) => setShowPixels(e.target.checked)} className="w-3.5 h-3.5" />
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: PIXEL_COLOR }} />Pixel version:
            </label>
            <span className={px.squares ? 'text-ink' : 'font-medium text-ink'}>{px.squares ? `${num(px.squares, 0)} squares, ${num(px.squares / 100, 2)} ha` : 'no square at all'}</span>
          </div>
        )}
        <div><dt className="inline">Mouse: </dt><dd className="inline text-ink">{at ? `${at.lat.toFixed(6)}, ${at.lon.toFixed(6)}` : '–'}</dd></div>
        {ready && <div>{compared ? <>Checked on Sentinel-2, <span className="text-ink">{longDate(scene.date)}</span></> : noSentinel ? 'No Sentinel-2 image to check on' : 'Not checked on Sentinel-2 yet'}</div>}
      </dl>
    </section>
  );
}
