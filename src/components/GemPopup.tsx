import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { Popup, type Map as MLMap } from 'maplibre-gl';
import { num, type GemMine } from '../lib/data';

/** Coordinates as GEM and Google Maps write them, with a button to copy them. */
export function Coordinates({ lat, lon }: { lat: number; lon: number }) {
  const [copied, setCopied] = useState(false);
  const text = `${lat}, ${lon}`;
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="num select-all">{text}</span>
      <button
        onClick={() => { void navigator.clipboard.writeText(text).then(() => setCopied(true)); }}
        aria-label={copied ? 'Copied' : 'Copy coordinates'} title={copied ? 'Copied' : 'Copy coordinates'}
        className="p-1 rounded text-muted hover:text-ink hover:bg-surfaceAlt"
      >{copied ? <Check size={14} /> : <Copy size={14} />}</button>
    </span>
  );
}

/** Opens on the map at one GEM mine, so the site being reviewed stays open beside it. */
export default function GemPopup({ map, mine, onClose }: { map: MLMap; mine: GemMine; onClose: () => void }) {
  const [box] = useState(() => document.createElement('div'));
  useEffect(() => {
    const p = new Popup({ closeButton: false, closeOnClick: false, offset: 12, maxWidth: '290px', className: 'gem-popup' })
      .setLngLat([mine.lon, mine.lat]).setDOMContent(box).addTo(map);
    return () => { p.remove(); };
  }, [map, mine, box]);

  return createPortal(
    <div className="text-[12.5px]">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[14px] font-semibold leading-snug">{mine.name}</h3>
        <button onClick={onClose} aria-label="Close iron mine" className="p-1 -mr-1 -mt-0.5 rounded text-muted hover:text-ink"><X size={15} /></button>
      </div>
      <p className="text-muted">Listed in GEM’s iron ore tracker · {mine.status}</p>
      <p className="mt-1.5"><Coordinates lat={mine.lat} lon={mine.lon} /></p>
      <p className="text-muted">{mine.location === 'exact' ? 'Exact location' : 'Approximate location, so the mine may be some km away'}</p>
      <p className="mt-1.5">{[mine.state, mine.country].filter(Boolean).join(', ')}</p>
      {mine.capacity_ttpa !== null && <p>Capacity: {num(mine.capacity_ttpa, 0)} thousand tonnes a year</p>}
      <p className="mt-1.5">Source: GEM tracker, Excel row {mine.source_row}</p>
      <p className="mt-2 flex gap-3">
        <a className="link inline-flex items-center gap-1" href={mine.gem_page} target="_blank" rel="noreferrer"><ExternalLink size={13} />GEM page</a>
        <a className="link inline-flex items-center gap-1" href={mine.maps_link} target="_blank" rel="noreferrer"><ExternalLink size={13} />Google Maps</a>
      </p>
    </div>,
    box,
  );
}
