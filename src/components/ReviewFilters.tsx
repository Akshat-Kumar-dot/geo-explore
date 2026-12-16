import { Check, Tags } from 'lucide-react';
import { TAGS, TAG_ORDER, num, type IronTag, type Mine } from '../lib/data';
import {
  CAN_SAVE, NO_FILTER, STATUS, STATUS_ORDER, TAG_STATUS, siteOf, type Filter, type Review, type Show,
} from '../lib/reviews';

/** Sidebar controls for one review: progress, and filters that apply to both the list and the map. */
export default function ReviewFilters({ review, mines, show, filter, editable, editingAs, onFilter, onTags, onEditAs }: {
  review: Review; mines: Mine[]; show: Show; filter: Filter; editable: boolean; editingAs: string | null;
  onFilter: (f: Filter) => void; onTags: () => void; onEditAs: () => void;
}) {
  const count = { todo: 0, reviewed: 0, check: 0 };
  const perTag = new Map<string, number>();
  const perIron = new Map<IronTag, number>();
  for (const m of mines) {
    perIron.set(m.iron_tag, (perIron.get(m.iron_tag) ?? 0) + 1);
    const s = siteOf(review, m.id);
    count[s.status] += 1;
    for (const t of s.tags) perTag.set(t, (perTag.get(t) ?? 0) + 1);
  }
  const done = mines.length ? (count.reviewed / mines.length) * 100 : 0;
  const filtering = filter.status !== null || filter.tags.length > 0 || filter.iron.length > 0;
  const toggleTag = (id: string) => onFilter({ ...filter, tags: filter.tags.includes(id) ? filter.tags.filter((t) => t !== id) : [...filter.tags, id] });
  const toggleIron = (t: IronTag) => onFilter({ ...filter, iron: filter.iron.includes(t) ? filter.iron.filter((x) => x !== t) : [...filter.iron, t] });
  const row = (on: boolean) => `w-full flex items-center gap-2 px-2 py-1 -mx-2 rounded-md text-left transition-colors ${on ? 'bg-mark font-medium' : 'hover:bg-surfaceAlt'}`;

  return (
    <div className="text-[13px]">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[14px] font-semibold truncate">{review.name}'s review</h2>
        <span className="num text-muted shrink-0">{num(count.reviewed)} of {num(mines.length)}</span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-line overflow-hidden" role="progressbar" aria-label="Reviewed" aria-valuenow={Math.round(done)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full" style={{ width: `${done}%`, background: STATUS.reviewed.color }} />
      </div>
      {!editable && (
        <div className="mt-3 rounded-lg bg-surfaceAlt px-3 py-2.5">
          {!CAN_SAVE ? <p>View only. Run the app with "npm run dev" to edit.</p> : editingAs ? (
            <>
              <p>View only. You are working as <b className="font-semibold">{editingAs}</b> on this computer.</p>
              <button
                onClick={() => { if (window.confirm(`Are you ${review.name}? Your changes will be saved in ${review.name}'s review, not in ${editingAs}'s.`)) onEditAs(); }}
                className="link mt-1.5 text-[12px]"
              >I am {review.name}</button>
            </>
          ) : (
            <>
              <p>View only. Are you {review.name}?</p>
              <button onClick={onEditAs} className="btn mt-2">Yes, let me edit</button>
            </>
          )}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        <h3 className="font-semibold">Filter</h3>
        {filtering && <button onClick={() => onFilter(NO_FILTER)} className="link text-[12px]">Clear filter</button>}
      </div>
      <div className="mt-1">
        {STATUS_ORDER.map((s) => (
          <button key={s} onClick={() => onFilter({ ...filter, status: filter.status === s ? null : s })} aria-pressed={filter.status === s} className={row(filter.status === s)}>
            <span className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-ink/30" style={{ background: STATUS[s].color }} />
            <span className="flex-1">{STATUS[s].label}</span>
            {filter.status === s && <Check size={14} />}
            <span className="num text-muted font-normal">{num(count[s])}</span>
          </button>
        ))}
      </div>
      <div className="mt-1.5 pt-1.5 border-t border-line max-h-[216px] overflow-y-auto overflow-x-hidden px-2 -mx-2">
        {show === 'original' ? TAG_ORDER.filter((t) => perIron.has(t)).map((t) => (
          <button key={t} onClick={() => toggleIron(t)} aria-pressed={filter.iron.includes(t)} className={row(filter.iron.includes(t))}>
            <span className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-ink/30" style={{ background: TAGS[t].color }} />
            <span className="flex-1">{TAGS[t].label}</span>
            {filter.iron.includes(t) && <Check size={14} />}
            <span className="num text-muted font-normal">{num(perIron.get(t) ?? 0)}</span>
          </button>
        )) : review.tags.map((t) => (
          <button
            key={t.id} onClick={() => toggleTag(t.id)} aria-pressed={filter.tags.includes(t.id)} className={row(filter.tags.includes(t.id))}
            title={`${TAG_STATUS[t.status].label}. ${t.meaning}`}
          >
            <span className="w-2.5 h-2.5 rounded-sm shrink-0 ring-1 ring-ink/30" style={{ background: t.color }} />
            <span className="flex-1 truncate">{t.name}</span>
            {filter.tags.includes(t.id) && <Check size={14} />}
            <span className="num text-muted font-normal">{num(perTag.get(t.id) ?? 0)}</span>
          </button>
        ))}
      </div>
      {editable && show === 'tags' && <button onClick={onTags} className="btn mt-2 w-full"><Tags size={15} />Edit tags</button>}
    </div>
  );
}
