import type { ReactNode } from 'react';
import { ChevronRight, ExternalLink, MapPin, X } from 'lucide-react';
import {
  TAGS, VIEWS, beltName, earthLink, ironEvidence, num, type AppData, type Mine, type View,
} from '../lib/data';
import CardHeading from './CardHeading';
import { Coordinates } from './GemPopup';
import type { SourceTab } from './SourceDialog';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[92px_1fr] gap-3 py-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export default function MineCard({ mine, data, view, review, onSource, onShowMine, onClose }: {
  mine: Mine; data: AppData; view: View; review: ReactNode;
  onSource: (tab: SourceTab) => void; onShowMine: () => void; onClose: () => void;
}) {
  const point = mine.shape === 'point';
  const belt = beltName(mine.belt);
  const ironRow = data.sources.gem.rows[mine.iron_mine_id];
  const wiki = ironRow?.values['GEM wiki page'];

  const sources: Array<{ tab: SourceTab; what: string; row: string }> = [
    ...(point ? [] : [{ tab: 'original' as const, what: 'Outline: Maus et al. 2022', row: `row ${mine.source_row}` }]),
    { tab: 'iron', what: `${point ? 'Mine' : 'Iron mine'}: GEM tracker`, row: `Excel row ${ironRow?.row}` },
    { tab: 'how', what: 'How we got it', row: '' },
    { tab: 'current', what: `Current file: ${VIEWS[view].file}.csv`, row: `row ${mine.row}` },
  ];

  return (
    <aside aria-label="Selected mine" className="w-full h-full md:h-auto overflow-y-auto bg-surface text-[13px]">
      <header className="flex items-start justify-between gap-2 pl-4 pr-2 pt-3">
        <div className="min-w-0 pt-0.5">
          <h2 className="text-[16px] font-semibold leading-snug break-words">{point ? mine.iron_mine : mine.id}</h2>
          <p className="text-muted">{point ? 'Iron mine with no outline' : 'Mine outline'}{belt ? ` · ${belt}` : ''}</p>
        </div>
        <button onClick={onClose} aria-label="Close card" className="btn !px-2 !border-transparent shrink-0"><X size={17} /></button>
      </header>

      {review}
      {review && <CardHeading title="Original data" note="Never changed" />}

      <dl className="px-4 pt-2 pb-3">
        <Fact label="Iron match">
          <span className="flex gap-2">
            <span className="mt-[5px] w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-ink/30" style={{ background: TAGS[mine.iron_tag].color }} />
            <span>{ironEvidence(mine)}</span>
          </span>
        </Fact>
        {!point && (
          <Fact label="Nearest iron mine">
            {wiki ? <a className="link" href={String(wiki)} target="_blank" rel="noreferrer">{mine.iron_mine}</a> : mine.iron_mine}
            <span className="block mt-1"><Coordinates lat={mine.iron_mine_lat} lon={mine.iron_mine_lon} /></span>
            <span className="block text-muted">{mine.iron_mine_km === 0 ? 'Inside this outline' : `${num(mine.iron_mine_km, 2)} km from this outline`}, {mine.iron_mine_location} location</span>
            <button onClick={onShowMine} className="btn mt-1.5 !h-8"><MapPin size={14} />Show on map</button>
          </Fact>
        )}
        {mine.iron_tag !== 'none' && mine.iron_mine_status && <Fact label="Mine status">{mine.iron_mine_status}</Fact>}
        {mine.checked_mineral && <Fact label="Mineral">{mine.checked_mineral} (checked by hand)</Fact>}
        {mine.area_ha !== null && <Fact label="Area"><span className="num">{num(mine.area_ha)} ha</span></Fact>}
        {point && <Fact label="Location">{mine.iron_mine_location === 'exact' ? 'Exact' : 'Approximate'}{`, ${num(mine.nearest_outline_km ?? 0, 2)} km from the nearest outline`}</Fact>}
        <Fact label={point ? 'Coordinates' : 'Outline centre'}><Coordinates lat={mine.lat} lon={mine.lon} /></Fact>
        <div className="mt-2 flex flex-wrap gap-2">
          <a className="btn" href={mine.maps_link} target="_blank" rel="noreferrer"><ExternalLink size={14} />Google Maps</a>
          <a className="btn" href={earthLink(mine.lat, mine.lon)} target="_blank" rel="noreferrer"><ExternalLink size={14} />Google Earth</a>
          {point && wiki && <a className="btn" href={String(wiki)} target="_blank" rel="noreferrer"><ExternalLink size={14} />GEM page</a>}
        </div>
      </dl>

      <section className="border-t border-line px-2 py-2">
        <h3 className="px-2 pt-1 pb-1 font-semibold">Source</h3>
        {sources.map((s) => (
          <button key={s.what} onClick={() => onSource(s.tab)} className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left hover:bg-surfaceAlt transition-colors">
            <span className="flex-1 min-w-0 break-words">{s.what}</span>
            {s.row && <span className="rounded bg-mark px-1.5 py-0.5 text-[12px] num whitespace-nowrap">{s.row}</span>}
            <ChevronRight size={15} className="text-muted shrink-0" />
          </button>
        ))}
      </section>
    </aside>
  );
}
