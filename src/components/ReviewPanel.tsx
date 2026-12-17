import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Plus, Save } from 'lucide-react';
import CardHeading from './CardHeading';
import {
  STATUS, STATUS_ORDER, TAG_STATUS, isTyping, labelOf, siteOf, tagsOf, type Review, type SiteReview, type Tag,
} from '../lib/reviews';

/** Stays open or closed from one site to the next. */
let guideOpen = false;

/** The review part of a site's card. Keyed by site, so a half-typed note always belongs to the right one. */
export default function ReviewPanel({ review, id, hint, editable, saving, failed, onChange, onRetry, onNewTag, onNext }: {
  review: Review; id: string; hint: string; editable: boolean; saving: boolean; failed: boolean;
  onChange: (change: Partial<SiteReview>) => void; onRetry: () => void; onNewTag: () => void;
  /** Null when every site is reviewed. Left out for a site that is not part of the list. */
  onNext?: (() => void) | null;
}) {
  const site = siteOf(review, id);
  const chosen = tagsOf(review, id);
  const [note, setNote] = useState(site.note);
  const [guide, setGuide] = useState(guideOpen);
  const unsaved = useRef<string | null>(null);
  const save = useRef(onChange);
  useEffect(() => { save.current = onChange; }, [onChange]);

  const flush = () => {
    if (unsaved.current === null) return;
    save.current({ note: unsaved.current });
    unsaved.current = null;
  };
  useEffect(() => {
    if (unsaved.current === null) return;
    const t = setTimeout(flush, 700);
    return () => clearTimeout(t);
  }, [note]);
  useEffect(() => flush, []);

  /** True while the note on screen is not the one in the file, including after a save that failed. */
  const noteChanged = note.trim() !== site.note.trim();
  const [pressed, setPressed] = useState(false);
  useEffect(() => {
    if (!pressed) return;
    const t = setTimeout(() => setPressed(false), 2000);
    return () => clearTimeout(t);
  }, [pressed]);
  const saveNow = () => {
    unsaved.current = null;
    if (failed) onRetry();
    if (noteChanged) onChange({ note });
    setPressed(true);
  };
  const savedAt = site.updated && new Date(site.updated).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const saveText = saving ? 'Saving…' : noteChanged ? 'Not saved yet' : failed ? 'The last change was not saved'
    : savedAt ? `Saved ${savedAt}` : 'Nothing to save yet';
  const confirmed = pressed && !saving && !failed && !noteChanged && Boolean(savedAt);

  const toggle = (tag: Tag) => {
    const on = site.tags.includes(tag.id);
    const tags = on ? site.tags.filter((t) => t !== tag.id) : [...site.tags, tag.id];
    // The first tag counts as reviewing the site; an "unsure" tag asks for another look.
    const status = !on && site.status === 'todo' ? (tag.status === 'unsure' ? 'check' : 'reviewed') : site.status;
    onChange({ tags, status });
  };

  const keys = useRef({ toggle, onNext });
  useEffect(() => { keys.current = { toggle, onNext }; });
  useEffect(() => {
    if (!editable) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping()) return;
      const tag = /^[1-9]$/.test(e.key) ? review.tags[Number(e.key) - 1] : undefined;
      if (tag) keys.current.toggle(tag);
      else if (e.key.toLowerCase() === 'n') keys.current.onNext?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editable, review.tags]);

  if (!editable) {
    return (
      <section aria-label="Review" className="mt-3">
        <CardHeading mark title={`${review.name}'s changes`} note="View only" />
        <div className="px-4 py-3">
          <p className="flex items-center gap-2 font-medium">
            <span className="w-2.5 h-2.5 rounded-full ring-1 ring-ink/30" style={{ background: STATUS[site.status].color }} />
            Current status: {STATUS[site.status].label}{site.updated && <span className="font-normal text-muted num">{site.updated.slice(0, 10)}</span>}
          </p>
          {chosen.map((t) => (
            <p key={t.id} className="mt-1.5 flex gap-2"><span className="mt-[5px] w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: t.color }} /><span><b className="font-medium">{t.name}.</b> <span className="text-muted">{t.meaning}</span></span></p>
          ))}
          {site.note && <p className="mt-1.5 whitespace-pre-wrap break-words">{site.note}</p>}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Review" className="mt-3">
      <CardHeading mark title="Your changes" note={`Saved in ${review.slug}.json`} />
      <div className="px-4 py-3">
        <p className="mb-1.5"><b className="font-semibold">Current status</b> <span className="text-muted">Have you finished this site?</span></p>
        <div role="group" aria-label="Current status" className="flex rounded-lg bg-surfaceAlt p-1">
          {STATUS_ORDER.map((s) => (
            <button
              key={s} onClick={() => onChange({ status: s })} aria-pressed={site.status === s}
              className={`flex-1 h-8 rounded-md text-[12.5px] transition-colors ${site.status === s ? 'bg-surface font-semibold shadow-sm' : 'text-muted hover:text-ink'}`}
            >{STATUS[s].label}</button>
          ))}
        </div>

        <p className="mt-1.5 text-[12px] text-muted">{onNext === undefined ? 'The tags go into the download of your drawn outlines.' : STATUS[site.status].meaning}</p>

        <p className="mt-3.5"><b className="font-semibold">Tags</b> <span className="text-muted">What is this place?</span></p>
        <p className="mt-1 text-[12px] text-muted">Hint: {hint}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {review.tags.map((t, i) => {
            const on = site.tags.includes(t.id);
            return (
              <button
                key={t.id} onClick={() => toggle(t)} aria-pressed={on}
                title={`${t.meaning || t.name}${i < 9 ? ` (key ${i + 1})` : ''}`}
                className={`h-8 pl-2 pr-2.5 rounded-lg border inline-flex items-center gap-1.5 text-[12.5px] transition-colors ${on ? 'border-ink bg-mark font-medium' : 'border-line hover:bg-surfaceAlt'}`}
              >
                <span className="w-3 h-3 rounded-sm" style={{ background: t.color }} />{t.name}
              </button>
            );
          })}
          <button onClick={onNewTag} className="h-8 px-2 rounded-lg border border-dashed border-line inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-ink hover:bg-surfaceAlt"><Plus size={14} />New tag</button>
        </div>
        {!chosen.length && site.status === 'reviewed' && <p className="mt-2 text-[12px] text-muted">Add a tag to give this site a training label.</p>}
        {chosen.length > 0 && (
          <p className="mt-2 text-[12px] text-muted">
            {labelOf(chosen) === 'conflict'
              ? <span className="text-ink">These tags disagree: one says it is a mine and another says it isn't.</span>
              : labelOf(chosen) ? <>Training label: <b className="font-medium text-ink">{Object.values(TAG_STATUS).find((s) => s.csv === labelOf(chosen))?.label}</b></> : 'These tags do not set a training label.'}
          </p>
        )}

        <details className="mt-2.5 rounded-lg bg-surfaceAlt" open={guide} onToggle={(e) => { guideOpen = e.currentTarget.open; setGuide(guideOpen); }}>
          <summary className="cursor-pointer px-3 py-2 text-[12.5px] font-medium">How to choose a tag</summary>
          <div className="px-3 pb-3 text-[12.5px]">
            <ol className="list-decimal pl-4 space-y-1 text-muted">
              <li>Look at the image first. A mine has a stepped pit, waste heaps or haul roads.</li>
              <li>If there is a mine, use the original data, the GEM page or a lease to find the mineral.</li>
              <li>Pick the tag whose meaning fits, and write what you checked in the note.</li>
              <li>If you are not sure, don't guess. Use an unsure tag or Check again.</li>
            </ol>
            <dl className="mt-2.5 space-y-1.5">
              {review.tags.map((t) => (
                <div key={t.id} className="flex gap-2">
                  <span className="mt-[4px] w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: t.color }} />
                  <div><dt className="inline font-medium">{t.name}: </dt><dd className="inline text-muted">{t.meaning || 'No meaning written yet.'}</dd></div>
                </div>
              ))}
            </dl>
          </div>
        </details>

        <label className="block mt-3">
          <span className="sr-only">Note</span>
          <textarea
            value={note} rows={2} maxLength={2000} placeholder="Note, such as what you saw or checked"
            onChange={(e) => { unsaved.current = e.target.value; setNote(e.target.value); }} onBlur={flush}
            className="w-full resize-y rounded-lg bg-surfaceAlt border border-line px-2.5 py-1.5 text-[13px] placeholder:text-muted"
          />
        </label>
        <div className="mt-2 flex items-center gap-3">
          <button onClick={saveNow} className="btn !bg-ink !text-surface !border-ink min-w-[92px]">
            {confirmed ? <><Check size={15} />Saved</> : <><Save size={15} />Save</>}
          </button>
          <span role="status" className="text-[12px] text-muted">{saveText}</span>
        </div>
        {onNext !== undefined && (
          <button onClick={() => onNext?.()} disabled={!onNext} className="btn mt-2 w-full disabled:opacity-60 disabled:pointer-events-none">
            {onNext ? <>Next not reviewed<ArrowRight size={15} /></> : 'Every site here is reviewed'}
          </button>
        )}
        <p className="mt-1.5 text-[11.5px] text-muted text-center">Keys: 1–9 for tags, N for next, O to switch the map</p>
      </div>
    </section>
  );
}
