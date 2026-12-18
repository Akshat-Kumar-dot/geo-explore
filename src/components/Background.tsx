import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import { FIRST_YEAR, THIS_YEAR, longDate, type Imagery } from '../lib/imagery';

/** Switches the map between Esri's sharp photos and Sentinel-2, where the date can be chosen. */
export default function Background({ imagery: i }: { imagery: Imagery }) {
  const at = i.scenes.findIndex((s) => s.date === i.scene?.date);
  const years = Array.from({ length: THIS_YEAR - FIRST_YEAR + 1 }, (_, n) => THIS_YEAR - n);
  const tab = (on: boolean) => `h-8 px-3 rounded-md text-[13px] whitespace-nowrap transition-colors ${on ? 'bg-ink text-surface font-medium' : 'text-ink hover:bg-surfaceAlt'}`;
  const pick = 'h-8 rounded-md border border-line bg-surface px-1.5 text-[13px] num';
  // Newest first, so "earlier" is the next one in the list.
  const go = (step: number) => { const s = i.scenes[at + step]; if (s) i.setDate(s.date); };

  return (
    <div className="absolute bottom-16 md:bottom-9 left-1/2 -translate-x-1/2 max-w-[calc(100%-24px)] rounded-lg bg-surface shadow-float p-1">
      <div className="flex flex-wrap items-center gap-1">
        <div role="group" aria-label="Background" className="flex">
          <button onClick={() => i.setBackground('photo')} aria-pressed={i.background === 'photo'} className={tab(i.background === 'photo')}>
            Photo{i.photo && <span className="ml-1.5 font-normal opacity-75 num">{longDate(i.photo)}</span>}
          </button>
          <button onClick={() => i.setBackground('sentinel')} aria-pressed={i.background === 'sentinel'} className={tab(i.background === 'sentinel')}>Sentinel-2</button>
        </div>
        {i.background === 'sentinel' && (
          <div className="flex items-center gap-1">
            <select aria-label="Year" value={i.year} onChange={(e) => i.setYear(Number(e.target.value))} className={pick}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <button aria-label="Earlier image" onClick={() => go(1)} disabled={at < 0 || at >= i.scenes.length - 1} className="btn !h-8 !px-1.5 disabled:opacity-40"><ChevronLeft size={16} /></button>
            <select aria-label="Image date" value={i.scene?.date ?? ''} onChange={(e) => i.setDate(e.target.value)} disabled={!i.scenes.length} className={`${pick} min-w-[168px]`}>
              {!i.scenes.length && <option value="">No images</option>}
              {i.scenes.map((s) => <option key={s.id} value={s.date}>{longDate(s.date)}, {Math.round(s.cloud)}% cloud</option>)}
            </select>
            <button aria-label="Later image" onClick={() => go(-1)} disabled={at <= 0} className="btn !h-8 !px-1.5 disabled:opacity-40"><ChevronRight size={16} /></button>
          </div>
        )}
      </div>
      {i.message && (
        <p role="status" className="flex items-center gap-1.5 px-2 pt-1 pb-0.5 text-[12px] text-muted">
          {i.loading && <LoaderCircle size={13} className="animate-spin" />}{i.message}
          {i.failed && <button onClick={i.retry} className="link">Try again</button>}
        </p>
      )}
    </div>
  );
}
