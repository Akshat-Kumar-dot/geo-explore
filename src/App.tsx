import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Moon, PenTool, Plus, Sun, Upload } from 'lucide-react';
import Brand from './components/Brand';
import DownloadDialog from './components/DownloadDialog';
import MineCard from './components/MineCard';
import MineMap, { type Focus } from './components/MineMap';
import OutlineCard from './components/OutlineCard';
import OutlineSection from './components/OutlineSection';
import NewReviewDialog from './components/NewReviewDialog';
import ReviewFilters from './components/ReviewFilters';
import ReviewPanel from './components/ReviewPanel';
import Sidebar from './components/Sidebar';
import SourceDialog, { type SourceTab } from './components/SourceDialog';
import TagDialog from './components/TagDialog';
import { BELTS, INDIA, VIEWS, loadData, num, reviewHint, sortMines, type AppData, type View } from './lib/data';
import { readKml } from './lib/kml';
import { useOutlines, type EditStart, type Outline, type OutlineDraft, type Ring } from './lib/outlines';
import { CAN_SAVE, NO_FILTER, STATUS, STATUS_ORDER, isTyping, passes, siteOf, useReviews, type Filter, type Show } from './lib/reviews';

/** ?view=iron&review=akshat&id=IND00205 reopens the same mine in the same review. */
const params = new URLSearchParams(window.location.search);
const firstView: View = params.get('view') === 'all' ? 'all' : 'iron';
const IRON_AREA: Focus['bbox'] = [
  Math.min(...BELTS.map((b) => b.bbox[0])), Math.min(...BELTS.map((b) => b.bbox[1])),
  Math.max(...BELTS.map((b) => b.bbox[2])), Math.max(...BELTS.map((b) => b.bbox[3])),
];
const home = (view: View): Focus => ({ bbox: view === 'all' ? INDIA : IRON_AREA });

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>(firstView);
  const [focus, setFocus] = useState<Focus>(() => home(firstView));
  const [selectedId, setSelectedId] = useState<string | null>(params.get('id'));
  const [sourceTab, setSourceTab] = useState<SourceTab | null>(null);
  const [downloads, setDownloads] = useState(false);
  const [newReview, setNewReview] = useState(false);
  const [editTags, setEditTags] = useState<'all' | 'add' | null>(null);
  const [reviewSlug, setReviewSlug] = useState<string | null>(params.get('review'));
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  const [show, setShow] = useState<Show>('tags');
  const [gemShown, setGemShown] = useState(false);
  /** Colours every site by whether it has been reviewed. */
  const [byStatus, setByStatus] = useState(false);
  /** The GEM mine whose popup is open; `fit` also brings the open outline into view with it. */
  const [gemOpen, setGemOpen] = useState<{ id: string; fit: boolean } | null>(null);
  const work = useReviews();
  const drawing = useOutlines();
  /** The open card of a mine that a reviewer added, and the outline being drawn. */
  const [outlineId, setOutlineId] = useState<string | null>(null);
  const [editing, setEditing] = useState<EditStart | null>(null);
  /** Polygons from a Google Earth file that are still to be checked, one after another. */
  const [waiting, setWaiting] = useState<EditStart[]>([]);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    loadData().then(setData, (e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const select = useCallback((id: string | null) => { setSelectedId(id); setSourceTab(null); setGemOpen(null); setOutlineId(null); }, []);
  const openGem = useCallback((id: string | null) => setGemOpen(id ? { id, fit: false } : null), []);
  const gemMine = data?.gem.features.find((f) => f.properties.id === gemOpen?.id)?.properties ?? null;
  const mine = data?.[view].features.find((f) => f.properties.id === selectedId)?.properties ?? null;

  /** The open review, or null for the original data. Only its owner can change it. */
  const review = work.reviews.find((r) => r.slug === reviewSlug) ?? null;
  const editable = CAN_SAVE && review !== null && review.slug === work.me;
  const myOutlines = useMemo(() => (review && show === 'tags' ? drawing.of(review.slug) : []), [review, show, drawing]);
  const outline = !mine && outlineId ? myOutlines.find((o) => o.properties.id === outlineId) ?? null : null;
  /** A click on a drawn outline opens the site it belongs to, or its own card if the mine is new. */
  const openOutline = useCallback((id: string) => {
    const site = myOutlines.find((o) => o.properties.id === id)?.properties.mine_id ?? null;
    if (site && data?.[view].features.some((f) => f.properties.id === site)) { select(site); return; }
    select(null); setOutlineId(id);
  }, [myOutlines, data, view, select]);
  const original = data?.[view].features.find((f) => f.properties.id === selectedId)?.geometry;
  const zoomTo = useCallback((ring: Ring) => {
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
    setFocus({ bbox: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
  }, []);
  const open = (start: EditStart) => { if (start.ring) zoomTo(start.ring); setEditing(start); };
  /** Opens the next imported polygon, or closes the drawing tool when there is none. */
  const nextImport = () => {
    const [first, ...rest] = waiting;
    setWaiting(rest);
    if (first) open(first); else setEditing(null);
  };
  /** Reads a KML file from Google Earth and opens its polygons one by one, so each is checked before it is saved. */
  const importKml = (mine_id: string | null) => {
    const pick = document.createElement('input');
    pick.type = 'file'; pick.accept = '.kml,application/vnd.google-earth.kml+xml';
    pick.onchange = async () => {
      const file = pick.files?.[0];
      if (!file) return;
      try {
        const found = readKml(await file.text());
        const holes = found.filter((f) => f.holes).length;
        if (holes) window.alert(`${holes} of the polygons have holes. Only their outer edge is imported.`);
        const starts = found.map((f, i) => ({ title: `Google Earth: ${f.name}${found.length > 1 ? ` (${i + 1} of ${found.length})` : ''}`, mine_id, made: 'google-earth' as const, ring: f.ring, id: null }));
        setWaiting(starts.slice(1));
        open(starts[0]);
      } catch (e) { window.alert(e instanceof Error ? e.message : String(e)); }
    };
    pick.click();
  };
  const edit = (o: Outline) => open({ title: `Editing ${o.properties.id}`, mine_id: o.properties.mine_id, made: o.properties.made, ring: o.geometry.coordinates[0], id: o.properties.id });
  const saveOutline = async (draft: OutlineDraft) => {
    if (!review || !editing) return;
    const saved = await drawing.save(review.slug, editing.id, draft);
    nextImport();
    if (!saved.properties.mine_id) setOutlineId(saved.properties.id);
  };
  const deleteOutline = (o: Outline) => {
    if (!review) return;
    const { id, mine_id } = o.properties;
    drawing.remove(review.slug, id).then(() => {
      // The tags of a mine that was only in this file go with it.
      if (!mine_id) { setOutlineId(null); if (review.sites[id]) work.saveSite(review.slug, id, { status: 'todo', tags: [], note: '' }); }
    }, (e: Error) => window.alert(`${id} was not deleted. ${e.message}`));
  };
  const ordered = useMemo(() => (data ? sortMines(data[view]) : []), [data, view]);
  const listed = useMemo(() => (review ? ordered.filter((m) => passes(review, filter, m)) : ordered), [ordered, review, filter]);

  const openReview = (slug: string | null) => { setReviewSlug(slug); setFilter(NO_FILTER); setShow('tags'); };
  /** The two sides filter by different things, so a filter never stays on where it can't be seen. */
  const changeShow = useCallback((next: Show) => { setShow(next); setFilter((f) => ({ ...f, tags: [], iron: [] })); }, []);

  /** The next site down the list that still needs a review, going back to the top at the end. */
  const nextTodo = () => {
    if (!review || !mine) return null;
    const at = ordered.findIndex((m) => m.id === mine.id);
    return [...ordered.slice(at + 1), ...ordered.slice(0, at)].find((m) => siteOf(review, m.id).status === 'todo') ?? null;
  };
  const next = nextTodo();

  useEffect(() => {
    if (!data) return;
    const q = new URLSearchParams({ view, ...(reviewSlug ? { review: reviewSlug } : {}), ...(mine ? { id: mine.id } : {}) });
    window.history.replaceState(null, '', `?${q}`);
  }, [data, view, reviewSlug, mine]);

  const dialogOpen = editing !== null || downloads || newReview || editTags !== null || sourceTab !== null;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dialogOpen) return;
      if (e.key === 'Escape') select(null);
      if (e.key.toLowerCase() === 'o' && review && !isTyping() && !e.ctrlKey && !e.metaKey && !e.altKey) changeShow(show === 'tags' ? 'original' : 'tags');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialogOpen, select, review, show, changeShow]);

  const changeView = (next: View) => {
    if (next === view) return;
    setView(next);
    // An outline that is in both views stays open; otherwise start from the whole area.
    if (!data?.[next].features.some((f) => f.properties.id === selectedId)) {
      select(null);
      setFocus(home(next));
    }
  };

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('geoexplore-theme', next ? 'dark' : 'light'); } catch { /* private window: not remembered */ }
  };

  return (
    <div className="h-full flex flex-col">
      {/* While an outline is being drawn, nothing else can be clicked by accident. */}
      <header inert={editing !== null} className="shrink-0 flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 bg-surface border-b border-line">
        <Brand />
        <div role="group" aria-label="Which mines to show" className="flex rounded-lg bg-surfaceAlt p-1">
          {(['all', 'iron'] as View[]).map((v) => (
            <button
              key={v} onClick={() => changeView(v)} aria-pressed={view === v}
              className={`h-8 px-3 rounded-md text-[13px] transition-colors ${view === v ? 'bg-surface font-semibold shadow-sm' : 'text-muted hover:text-ink'}`}
            >
              {VIEWS[v].label}{data && <span className="ml-1.5 font-normal text-muted num">{num(data[v].features.length)}</span>}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Whose work to show" className="flex flex-wrap items-center rounded-lg bg-surfaceAlt p-1">
          {[{ slug: null, name: 'Original' }, ...work.reviews].map((r) => (
            <button
              key={r.slug ?? ''} onClick={() => openReview(r.slug)} aria-pressed={(review?.slug ?? null) === r.slug}
              className={`h-8 px-3 rounded-md text-[13px] max-w-[160px] truncate transition-colors ${(review?.slug ?? null) === r.slug ? 'bg-surface font-semibold shadow-sm' : 'text-muted hover:text-ink'}`}
            >{r.name}</button>
          ))}
          {CAN_SAVE && (
            <button onClick={() => setNewReview(true)} className="h-8 px-2.5 rounded-md text-[13px] text-muted hover:text-ink inline-flex items-center gap-1"><Plus size={15} />New review</button>
          )}
        </div>
        {editable && <span role="status" className="text-[12px] text-muted">{work.saving ? 'Saving…' : 'Saved'}</span>}
        <div className="ml-auto flex gap-2">
          <button className="btn" onClick={() => setDownloads(true)} disabled={!data}><Download size={15} />Download data</button>
          <button className="btn !px-2.5" onClick={toggleTheme} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {[...(work.error ? [work.error] : []), ...work.problems, ...drawing.problems].map((m) => (
        <p key={m} role="alert" className="shrink-0 px-4 py-2 text-[13px] bg-mark border-b border-line">{m}</p>
      ))}
      {error && (
        <p role="alert" className="m-6 text-[14px]">
          {error}. Run <code>pipeline/export_map_data.py</code> to create the data files, then reload.
        </p>
      )}
      {!data && !error && <p className="m-6 text-[14px] text-muted">Loading mines…</p>}

      {data && (
        <main className="relative flex-1 min-h-0 flex flex-col-reverse md:flex-row">
          {/* On narrow screens the card takes the list's place under the map instead of covering it. */}
          <div inert={editing !== null} className={`min-h-0 h-[46%] md:h-auto shrink-0 transition-opacity ${editing ? 'opacity-40' : ''} ${mine || outline || editing ? 'hidden md:block' : ''}`}>
            <Sidebar
              key={view} rows={listed} view={view} selectedId={mine?.id ?? null} review={review} show={show}
              filters={review && (
                <ReviewFilters
                  review={review} mines={ordered} show={show} filter={filter} editable={editable}
                  editingAs={work.reviews.find((r) => r.slug === work.me)?.name ?? null}
                  onFilter={setFilter} onTags={() => setEditTags('all')} onEditAs={() => work.setMe(review.slug)}
                />
              )}
              onSelect={select} onFocus={(bbox) => { select(null); setFocus({ bbox }); }}
            />
          </div>
          {mine && !editing && (
            <div className="min-h-0 h-[46%] shrink-0 md:absolute md:z-10 md:top-3 md:right-3 md:h-auto md:max-h-[calc(100%-24px)] md:w-[348px] md:flex md:rounded-xl md:shadow-float overflow-hidden border-t md:border-0 border-line">
              <MineCard
                key={mine.id} mine={mine} data={data} view={view} onSource={setSourceTab} onClose={() => select(null)}
                onShowMine={() => { setGemShown(true); setGemOpen({ id: mine.iron_mine_id, fit: true }); }}
                review={review && (<>
                  <OutlineSection
                    name={review.name} slug={review.slug} editable={editable} outlines={myOutlines.filter((o) => o.properties.mine_id === mine.id)}
                    holes={original?.type === 'Polygon' && original.coordinates.length > 1}
                    onNew={() => setEditing({ title: `New outline for ${mine.shape === 'point' ? mine.iron_mine : mine.id}`, mine_id: mine.id, made: 'new', ring: null, id: null })}
                    onCopy={original?.type === 'Polygon' ? () => open({ title: `Copy of ${mine.id}`, mine_id: mine.id, made: 'copy', ring: original.coordinates[0] as Ring, id: null }) : undefined}
                    onImport={() => importKml(mine.id)} onEdit={edit} onDelete={deleteOutline} onZoom={(o) => zoomTo(o.geometry.coordinates[0])}
                  />
                  <ReviewPanel
                    key={`${review.slug}/${mine.id}`} review={review} id={mine.id} hint={reviewHint(mine)} editable={editable} saving={work.saving} failed={work.error !== null}
                    onChange={(change) => work.saveSite(review.slug, mine.id, change)}
                    onRetry={work.retry} onNewTag={() => setEditTags('add')} onNext={next && (() => select(next.id))}
                  />
                </>)}
              />
            </div>
          )}
          {review && outline && !editing && (
            <div className="min-h-0 h-[46%] shrink-0 md:absolute md:z-10 md:top-3 md:right-3 md:h-auto md:max-h-[calc(100%-24px)] md:w-[348px] md:flex md:rounded-xl md:shadow-float overflow-hidden border-t md:border-0 border-line">
              <OutlineCard key={outline.properties.id} outline={outline} onClose={() => setOutlineId(null)}>
                <OutlineSection
                  name={review.name} slug={review.slug} editable={editable} outlines={[outline]}
                  onEdit={edit} onDelete={deleteOutline} onZoom={(o) => zoomTo(o.geometry.coordinates[0])}
                />
                <ReviewPanel
                  key={`${review.slug}/${outline.properties.id}`} review={review} id={outline.properties.id} editable={editable} saving={work.saving} failed={work.error !== null}
                  hint="You found this mine yourself, so there is no original data to compare with." onChange={(change) => work.saveSite(review.slug, outline.properties.id, change)}
                  onRetry={work.retry} onNewTag={() => setEditTags('add')}
                />
              </OutlineCard>
            </div>
          )}
          <div className="relative flex-1 min-w-0 min-h-0">
            <MineMap
              data={data} view={view} review={review} show={show} byStatus={byStatus} filter={filter} selected={mine} focus={focus}
              gemShown={gemShown} gemMine={gemMine} gemFit={gemOpen?.fit ?? false} onSelect={select} onGem={openGem}
              outlines={myOutlines} outline={outline} editing={editing} onOutline={openOutline} onSaveOutline={saveOutline} onEndEdit={nextImport}
            />
            <div className={`absolute top-3 left-3 flex flex-col items-start gap-2 ${editing ? 'hidden' : ''}`}>
              {review && (
                <div role="group" aria-label="What the map shows" className="flex rounded-lg bg-surface shadow-float p-1">
                  {([['original', 'Original data'], ['tags', `${review.name}'s tags`]] as const).map(([id, label]) => (
                    <button
                      key={id} onClick={() => changeShow(id)} aria-pressed={show === id}
                      className={`h-8 px-3 rounded-md text-[13px] transition-colors ${show === id ? 'bg-ink text-surface font-medium' : 'text-ink hover:bg-surfaceAlt'}`}
                    >{label}</button>
                  ))}
                </div>
              )}
              {editable && show === 'tags' && !mine && !outline && (
                <button onClick={() => setEditing({ title: 'New mine', mine_id: null, made: 'new', ring: null, id: null })} className="btn shadow-float !border-transparent"><PenTool size={15} />Draw a new mine</button>
              )}
              {editable && show === 'tags' && !mine && !outline && (
                <button onClick={() => importKml(null)} className="btn shadow-float !border-transparent"><Upload size={15} />Import from Google Earth</button>
              )}
              {review && (
                <div className="rounded-lg bg-surface shadow-float px-3 py-2 text-[13px]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={byStatus} onChange={(e) => setByStatus(e.target.checked)} className="w-4 h-4" />
                    Show reviewed and not reviewed
                  </label>
                  {byStatus && (
                    <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
                      {STATUS_ORDER.map((s) => (
                        <span key={s} className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full ring-1 ring-ink/30" style={{ background: STATUS[s].color }} />{STATUS[s].label}
                          <span className="num">{num(ordered.filter((m) => siteOf(review, m.id).status === s).length)}</span>
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              )}
              <div className="rounded-lg bg-surface shadow-float px-3 py-2 text-[13px]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={gemShown} onChange={(e) => { setGemShown(e.target.checked); setGemOpen(null); }} className="w-4 h-4" />
                  All GEM iron mines <span className="num text-muted">{num(data.gem.features.length)}</span>
                </label>
                {gemShown && (
                  <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#e11d8f] ring-1 ring-white" />Exact location</span>
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#e11d8f]" />Approximate</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </main>
      )}

      {data && mine && sourceTab && <SourceDialog mine={mine} data={data} view={view} start={sourceTab} onClose={() => setSourceTab(null)} />}
      {data && downloads && <DownloadDialog data={data} reviews={work.reviews} outlinesOf={drawing.of} onClose={() => setDownloads(false)} />}
      {newReview && <NewReviewDialog onCreate={async (name) => openReview((await work.create(name)).slug)} onClose={() => setNewReview(false)} />}
      {review && editable && editTags && (
        <TagDialog review={review} addNew={editTags === 'add'} onSave={(tags) => work.saveTags(review.slug, tags)} onClose={() => setEditTags(null)} />
      )}
    </div>
  );
}
