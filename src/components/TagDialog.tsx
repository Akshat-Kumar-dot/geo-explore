import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { TAG_STATUS, type Review, type Tag, type TagStatus } from '../lib/reviews';

const PALETTE = ['#f472b6', '#facc15', '#60a5fa', '#c084fc', '#34d399', '#fb923c', '#f87171', '#e2e8f0'];
const blank = (n: number): Tag => ({ id: '', name: '', color: PALETTE[n % PALETTE.length], status: 'mine', meaning: '' });
const field = 'h-9 rounded-lg bg-surfaceAlt border border-line px-2.5 text-[13px] placeholder:text-muted';

export default function TagDialog({ review, addNew, onSave, onClose }: {
  review: Review; addNew: boolean; onSave: (tags: Tag[]) => Promise<void>; onClose: () => void;
}) {
  const [tags, setTags] = useState<Tag[]>(() => (addNew ? [...review.tags, blank(review.tags.length)] : review.tags));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const change = (i: number, part: Partial<Tag>) => setTags((all) => all.map((t, n) => (n === i ? { ...t, ...part } : t)));
  const uses = (id: string) => (id ? Object.values(review.sites).filter((s) => s.tags.includes(id)).length : 0);
  const removed = review.tags.filter((t) => uses(t.id) && !tags.some((x) => x.id === t.id));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await onSave(tags); onClose(); } catch (x) { setError(x instanceof Error ? x.message : String(x)); setBusy(false); }
  };

  return (
    <Modal title={`${review.name}'s tags`} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="text-[13px] text-muted">
          The status sets the label in the training download. “Just a note” tags leave the label alone.
        </p>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {tags.map((t, i) => (
            <li key={t.id || `new-${i}`} className="py-3 grid grid-cols-[40px_1fr_132px_36px] gap-2 items-center">
              <input
                type="color" value={t.color} aria-label={`Colour of ${t.name || 'new tag'}`} onChange={(e) => change(i, { color: e.target.value })}
                className="h-9 w-10 rounded-lg border border-line bg-surfaceAlt p-1 cursor-pointer"
              />
              <input
                value={t.name} aria-label="Tag name" placeholder="Tag name" maxLength={40} required data-first-focus={(addNew && i === review.tags.length) || undefined}
                onChange={(e) => change(i, { name: e.target.value })} className={`${field} min-w-0`}
              />
              <select value={t.status} aria-label={`Status of ${t.name || 'new tag'}`} onChange={(e) => change(i, { status: e.target.value as TagStatus })} className={field}>
                {Object.entries(TAG_STATUS).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
              </select>
              <button type="button" onClick={() => setTags((all) => all.filter((_, n) => n !== i))} aria-label={`Delete ${t.name || 'new tag'}`} className="h-9 grid place-items-center rounded-lg text-muted hover:text-ink hover:bg-surfaceAlt"><Trash2 size={16} /></button>
              <input
                value={t.meaning} aria-label={`Meaning of ${t.name || 'new tag'}`} placeholder="Meaning: when should this tag be used?" maxLength={300}
                onChange={(e) => change(i, { meaning: e.target.value })} className={`${field} col-start-2 col-span-3`}
              />
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setTags((all) => [...all, blank(all.length)])} className="btn mt-3"><Plus size={15} />Add tag</button>
        {removed.map((t) => <p key={t.id} className="mt-3 text-[13px]">Saving will also take “{t.name}” off {uses(t.id)} {uses(t.id) === 1 ? 'site' : 'sites'}.</p>)}
        {error && <p role="alert" className="mt-3 rounded-lg bg-mark px-3 py-2 text-[13px]">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button disabled={busy} className="btn !bg-ink !text-surface !border-ink">Save tags</button>
        </div>
      </form>
    </Modal>
  );
}
