import { useMemo, useState, type ReactNode } from 'react';
import { CircleCheck, CircleHelp, Search } from 'lucide-react';
import {
  ALL_COLOR, BELTS, INDIA, TAGS, TAG_ORDER, beltName, num, type IronTag, type Mine, type View,
} from '../lib/data';
import { STATUS, siteColor, siteOf, tagsOf, type Review, type Show } from '../lib/reviews';

const swatch = (color: string) => <span className="block w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-ink/30" style={{ background: color }} />;

/** `rows` is what the filter lets through; `review` and `filters` are set while a review is open. */
export default function Sidebar({ rows, view, selectedId, review, show, filters, onSelect, onFocus }: {
  rows: Mine[]; view: View; selectedId: string | null; review: Review | null; show: Show; filters: ReactNode;
  onSelect: (id: string) => void; onFocus: (bbox: [number, number, number, number]) => void;
}) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = q
    ? rows.filter((m) => [m.id, m.iron_mine, beltName(m.belt) ?? ''].some((t) => t.toLowerCase().includes(q)))
    : rows;
  const counts = useMemo(() => {
    const c = new Map<IronTag, number>();
    for (const m of rows) c.set(m.iron_tag, (c.get(m.iron_tag) ?? 0) + 1);
    return c;
  }, [rows]);

  const sub = (m: Mine) => {
    if (review && show === 'tags') {
      const tags = tagsOf(review, m.id);
      return tags.length ? tags.map((t) => t.name).join(', ') : STATUS[siteOf(review, m.id).status].label;
    }
    if (m.shape === 'point') return `No outline · ${beltName(m.belt)}`;
    return `${num(m.area_ha ?? 0)} ha${m.iron_tag === 'none' ? '' : ` · ${m.iron_mine}`}`;
  };
  const color = (m: Mine) => {
    if (review && show === 'tags') return siteColor(review, m.id);
    return !review && view === 'all' ? ALL_COLOR : TAGS[m.iron_tag].color;
  };
  const jumps = view === 'iron'
    ? BELTS.map((b) => ({ label: b.name, title: b.states, bbox: b.bbox }))
    : [{ label: 'Show all of India', title: undefined, bbox: INDIA }];

  return (
    <section aria-label="Mine list" className="h-full w-full md:w-[320px] overflow-y-auto md:overflow-visible md:flex md:flex-col bg-surface border-t md:border-t-0 md:border-r border-line">
      <div className="px-4 pt-4 pb-3 border-b border-line">
        {review ? filters : view === 'iron' ? (
          <>
            <ul className="space-y-1.5 text-[13px]">
              {TAG_ORDER.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  {swatch(TAGS[t].color)}<span className="flex-1">{TAGS[t].label}</span><span className="num text-muted">{counts.get(t) ?? 0}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2.5 text-[12px] leading-snug text-muted">Matched by distance, not checked by hand. Some may be manganese or other mines.</p>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-[13px]">{swatch(ALL_COLOR)}<span className="flex-1">Mine outline, any mineral</span><span className="num text-muted">{num(rows.length)}</span></div>
            <p className="mt-2 text-[12px] leading-snug text-muted">The source does not say which mineral each mine produces.</p>
          </>
        )}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {jumps.map((j) => (
            <button key={j.label} title={j.title} onClick={() => onFocus(j.bbox)} className="h-8 px-2.5 rounded-lg bg-surfaceAlt text-[12px] hover:bg-line transition-colors">{j.label}</button>
          ))}
        </div>
        <label className="relative block mt-3">
          <span className="sr-only">Search mines</span>
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by id or iron mine"
            className="h-9 w-full rounded-lg bg-surfaceAlt border border-line pl-9 pr-3 text-[13px] placeholder:text-muted"
          />
        </label>
      </div>
      <ul className="md:flex-1 min-h-0 md:overflow-y-auto py-1.5">
        {found.map((m) => (
          <li key={m.id} className="px-1.5 [content-visibility:auto] [contain-intrinsic-size:auto_52px]">
            <button
              onClick={() => onSelect(m.id)} aria-current={m.id === selectedId || undefined}
              className={`w-full flex gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${m.id === selectedId ? 'bg-mark' : 'hover:bg-surfaceAlt'}`}
            >
              <span className="mt-[5px] shrink-0">{swatch(color(m))}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium truncate">{m.shape === 'point' ? m.iron_mine : m.id}</span>
                <span className="block text-[12px] text-muted truncate num">{sub(m)}</span>
              </span>
              {review && siteOf(review, m.id).status === 'reviewed' && <CircleCheck size={16} aria-label="Reviewed" className="mt-0.5 shrink-0" />}
              {review && siteOf(review, m.id).status === 'check' && <CircleHelp size={16} aria-label="Check again" className="mt-0.5 shrink-0" />}
            </button>
          </li>
        ))}
        {!found.length && <li className="px-4 py-3 text-[13px] text-muted">{q ? `No mine matches “${query}”.` : 'No site matches this filter.'}</li>}
      </ul>
    </section>
  );
}
