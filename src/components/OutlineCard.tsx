import type { ReactNode } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { earthLink } from '../lib/data';
import { middle, type Outline } from '../lib/outlines';
import { Coordinates } from './GemPopup';

/** The card of a mine that a reviewer found and drew, which the original data does not have. */
export default function OutlineCard({ outline, onClose, children }: { outline: Outline; onClose: () => void; children: ReactNode }) {
  const { lon, lat } = middle(outline.geometry.coordinates[0]);
  const at = { lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)) };
  return (
    <aside aria-label="Selected outline" className="w-full h-full md:h-auto overflow-y-auto bg-surface text-[13px]">
      <header className="flex items-start justify-between gap-2 pl-4 pr-2 pt-3">
        <div className="min-w-0 pt-0.5">
          <h2 className="text-[16px] font-semibold leading-snug break-words">{outline.properties.id}</h2>
          <p className="text-muted">Added by hand, not in the original data</p>
        </div>
        <button onClick={onClose} aria-label="Close card" className="btn !px-2 !border-transparent shrink-0"><X size={17} /></button>
      </header>
      {children}
      <div className="px-4 py-3 border-t border-line">
        <p className="text-muted">Centre</p>
        <Coordinates lat={at.lat} lon={at.lon} />
        <p className="mt-2 flex flex-wrap gap-2"><a className="btn" href={`https://www.google.com/maps/@?api=1&map_action=map&center=${at.lat},${at.lon}&zoom=15&basemap=satellite`} target="_blank" rel="noreferrer"><ExternalLink size={14} />Google Maps</a><a className="btn" href={earthLink(at.lat, at.lon)} target="_blank" rel="noreferrer"><ExternalLink size={14} />Google Earth</a></p>
      </div>
    </aside>
  );
}
