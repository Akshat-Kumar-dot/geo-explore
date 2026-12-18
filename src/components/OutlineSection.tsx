import { Copy, Pencil, PenTool, Trash2, Upload, ZoomIn } from 'lucide-react';
import { num } from '../lib/data';
import { longDate } from '../lib/imagery';
import type { Outline } from '../lib/outlines';
import CardHeading from './CardHeading';

/** The outlines a reviewer drew for one site, with the buttons to draw more. */
export default function OutlineSection({ name, slug, outlines, editable, holes = false, onNew, onCopy, onImport, onEdit, onDelete, onZoom }: {
  name: string; slug: string; outlines: Outline[]; editable: boolean;
  /** The original outline has holes, which a copy leaves out. */
  holes?: boolean;
  onNew?: () => void; onCopy?: () => void; onImport?: () => void; onEdit: (o: Outline) => void; onDelete: (o: Outline) => void; onZoom: (o: Outline) => void;
}) {
  if (!editable && !outlines.length) return null;
  const small = 'btn !h-8 !px-2.5';
  return (
    <section aria-label="Drawn outlines" className="mt-3">
      <CardHeading mark title={editable ? 'Your outline' : `${name}'s outline`} note={editable ? `Saved in ${slug}.geojson` : 'View only'} />
      <div className="px-4 py-3">
        {outlines.map((o) => {
          const p = o.properties;
          return (
            <div key={p.id} className="mb-3 last:mb-0">
              <p className="font-medium num">{p.id} <span className="font-normal text-muted">{num(p.area_ha, 2)} ha, {o.geometry.coordinates[0].length - 1} corners</span></p>
              <p className="text-[12px] text-muted">Pixel version: {num(p.pixel_squares, 0)} squares of 10 m, {num(p.pixel_area_ha, 2)} ha</p>
              <p className="text-[12px] text-muted">{p.sentinel_date ? `Matches the Sentinel-2 image of ${longDate(p.sentinel_date)}` : 'Not checked on Sentinel-2, so do not train on it yet'}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button onClick={() => onZoom(o)} className={small}><ZoomIn size={14} />Show</button>
                {editable && <button onClick={() => onEdit(o)} className={small}><Pencil size={14} />Edit</button>}
                {editable && <button onClick={() => { if (window.confirm(`Delete outline ${p.id}? This can't be undone here.`)) onDelete(o); }} className={small}><Trash2 size={14} />Delete</button>}
              </div>
            </div>
          );
        })}
        {editable && (onCopy || onNew) && (
          <>
            {!outlines.length && <p className="mb-2 text-muted">{onCopy ? 'Fix a copy of the original outline, or draw your own from the start.' : 'Nobody has outlined this mine yet.'}</p>}
            <div className="flex flex-wrap gap-1.5">
              {onCopy && <button onClick={onCopy} className={small}><Copy size={14} />Edit a copy</button>}
              {onNew && <button onClick={onNew} className={small}><PenTool size={14} />{outlines.length ? 'Draw another' : 'Draw new'}</button>}
              {onImport && <button onClick={onImport} className={small}><Upload size={14} />From Google Earth</button>}
            </div>
            {onCopy && holes && <p className="mt-2 text-[12px] text-muted">The original has holes in it. A copy leaves them out.</p>}
          </>
        )}
      </div>
    </section>
  );
}
