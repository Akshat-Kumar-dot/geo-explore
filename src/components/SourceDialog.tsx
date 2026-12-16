import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Download, ExternalLink } from 'lucide-react';
import Modal from './Modal';
import {
  SOURCES, VIEWS, beltName, dataFile, ironEvidence, localFile, num,
  type AppData, type Cell, type Mine, type View,
} from '../lib/data';

type Tab = 'original' | 'how' | 'current';
/** Where the dialog opens; 'iron' is the original-source tab, scrolled to the iron mine's row. */
export type SourceTab = Tab | 'iron';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'original', label: '1. Original source' },
  { id: 'how', label: '2. How we got it' },
  { id: 'current', label: '3. Current data file' },
];

const show = (v: Cell | undefined) => (v === null || v === undefined || v === '' ? '' : String(v));

/** One source row, laid out top to bottom because the originals are up to 25 columns wide. */
function RecordTable({ values, letters }: { values: Record<string, Cell>; letters?: Record<string, string> }) {
  const filled = Object.entries(values).filter(([, v]) => show(v) !== '');
  const blank = Object.keys(values).length - filled.length;
  return (
    <>
      <div className="mt-3 rounded-lg border border-line overflow-hidden">
        <table className="w-full text-[12.5px] border-collapse">
          <tbody>
            {filled.map(([k, v]) => (
              <tr key={k} className="border-b border-line last:border-0 align-top">
                {letters && <td className="w-9 px-2 py-1.5 text-center text-muted bg-surfaceAlt">{letters[k]}</td>}
                <th scope="row" className="w-[38%] px-3 py-1.5 text-left font-medium text-muted">{k}</th>
                <td className="px-3 py-1.5 break-words [overflow-wrap:anywhere]">
                  {/^https?:\/\//.test(show(v)) ? <a className="link" href={show(v)} target="_blank" rel="noreferrer">{show(v)}</a> : show(v)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {blank > 0 && <p className="mt-1.5 text-[12px] text-muted">{blank} more columns are blank in this row.</p>}
    </>
  );
}

function SourceBlock({ source, heading, file, where, jump = false, children }: {
  source: keyof typeof SOURCES; heading: string; file: string; where: string; jump?: boolean; children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (jump) ref.current?.scrollIntoView({ block: 'start' }); }, [jump]);
  const s = SOURCES[source];
  const local = localFile(s.local);
  return (
    <section ref={ref} className="mt-7 first:mt-0 scroll-mt-4">
      <h3 className="text-[14px] font-semibold">{heading}</h3>
      <p className="mt-0.5 text-[13px]">{s.name}</p>
      <p className="mt-2 text-[13px]"><span className="rounded bg-mark px-1.5 py-0.5 font-medium num">{where}</span></p>
      <p className="mt-1.5 text-[12px] text-muted break-words [overflow-wrap:anywhere]">{file}</p>
      {children}
      <div className="mt-3 flex flex-wrap gap-2">
        {local && <a className="btn" href={local.href} download={local.name}><Download size={14} />Original file ({local.size})</a>}
        <a className="btn" href={s.page} target="_blank" rel="noreferrer"><ExternalLink size={14} />{s.pageLabel} page</a>
      </div>
    </section>
  );
}

function Original({ mine, data, toIron }: { mine: Mine; data: AppData; toIron: boolean }) {
  const { maus, gem, jasansky } = data.sources;
  const isGem = mine.iron_mine_dataset === 'GEM';
  const row = (isGem ? gem : jasansky).rows[mine.iron_mine_id];
  return (
    <>
      {mine.shape === 'outline' && (
        <SourceBlock
          source="maus" heading="The outline" file={maus.file}
          where={`Row ${mine.source_row} of ${num(maus.total)} (column "fid")`}
        >
          <RecordTable values={maus.rows[mine.source_row]} />
          <p className="mt-1.5 text-[12px] text-muted">
            AREA is in km². The source gives no mine name or mineral. Open the file in QGIS to find this row.
          </p>
        </SourceBlock>
      )}
      {row && (
        <SourceBlock
          jump={toIron} source={isGem ? 'gem' : 'jasansky'}
          heading={mine.shape === 'point' ? 'The mine' : mine.iron_tag === 'none' ? 'The nearest iron mine (not a match)' : 'The iron mine it was matched to'}
          file={(isGem ? gem : jasansky).file}
          where={isGem ? `Excel row ${row.row}, sheet "${gem.table}"` : `Row ${row.row} of ${num(jasansky.total)} (column "fid")`}
        >
          <RecordTable values={row.values} letters={isGem ? gem.letters : undefined} />
        </SourceBlock>
      )}
    </>
  );
}

function How({ mine, view }: { mine: Mine; view: View }) {
  const belt = beltName(mine.belt);
  const steps = mine.shape === 'point'
    ? [
        <>We took every mine in the GEM tracker where the country is India.</>,
        <>We kept this one because its location falls inside our box around the {belt} belt.</>,
        <>We measured the distance to the nearest mine outline in the belts: {num(mine.nearest_outline_km ?? 0, 2)} km.</>,
        <>That is more than 2 km, so we treat the mine as having no outline and show it as a point.</>,
      ]
    : [
        <>We took row {mine.source_row} from the Maus file because its country code is IND. The shape was not changed.</>,
        <>We gave it the id {mine.id}. The original has no id of its own apart from the row number.</>,
        belt
          ? <>It falls inside our box around the {belt} belt, so it is also in the iron mines file.</>
          : <>It is outside our three iron belts, so it is only in the all-mines file.</>,
        <>We compared it with the iron mine locations. {ironEvidence(mine)}: {mine.iron_mine}.</>,
      ];
  return (
    <>
      <ol className="list-decimal pl-5 space-y-2.5 text-[13.5px] leading-relaxed">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      {mine.shape === 'outline' && (
        <p className="mt-4 rounded-lg bg-surfaceAlt px-3.5 py-3 text-[13px] leading-relaxed">
          {mine.checked_mineral
            ? <>The mineral was checked by hand in the review workbook: <b>{mine.checked_mineral}</b>.</>
            : <>The iron match is based on distance only. A manganese or other mine close to an iron mine would look the same here.</>}
        </p>
      )}
      <p className="mt-4 text-[12px] text-muted">
        Scripts: pipeline/build_iron_inventory.py, then pipeline/export_map_data.py, which writes {VIEWS[view].file}.csv.
      </p>
    </>
  );
}

/** The row as it sits in the CSV, with its neighbours, numbered the way Excel numbers it. */
function Current({ mine, data, view }: { mine: Mine; data: AppData; view: View }) {
  const mines = data[view].features.map((f) => f.properties);
  const at = mine.row - 2;
  const from = Math.max(0, Math.min(at - 2, mines.length - 5));
  const cols = Object.keys(mine).filter((k) => k !== 'row') as Array<keyof Mine>;
  return (
    <>
      <p className="text-[13px]">
        <span className="rounded bg-mark px-1.5 py-0.5 font-medium num">Row {mine.row} of {num(mines.length + 1)}</span>
      </p>
      <p className="mt-1.5 text-[12px] text-muted">public/data/{VIEWS[view].file}.csv</p>
      <div className="mt-3 overflow-x-auto rounded-lg border border-line" tabIndex={0} role="region" aria-label="Rows from the CSV file">
        <table className="text-[12px] border-collapse">
          <thead>
            <tr className="bg-surfaceAlt">
              <th className="sticky left-0 bg-surfaceAlt px-2.5 py-1.5 text-center font-medium text-muted border-r border-line">1</th>
              {cols.map((c) => <th key={c} className="px-2.5 py-1.5 text-left font-semibold whitespace-nowrap border-r border-line">{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {mines.slice(from, from + 5).map((m) => (
              <tr key={m.row} aria-current={m.row === mine.row || undefined} className={`border-t border-line ${m.row === mine.row ? 'bg-mark font-medium' : 'text-muted'}`}>
                <td className={`sticky left-0 px-2.5 py-1.5 text-center border-r border-line ${m.row === mine.row ? 'bg-mark' : 'bg-surfaceAlt'}`}>{m.row}</td>
                {cols.map((c) => (
                  <td key={c} title={show(m[c])} className="px-2.5 py-1.5 whitespace-nowrap max-w-[220px] overflow-hidden text-ellipsis border-r border-line">{show(m[c])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1.5 text-[12px] text-muted">Scroll sideways to see every column.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a className="btn" href={dataFile(view, 'csv')} download><Download size={14} />CSV</a>
        <a className="btn" href={dataFile(view, 'geojson')} download><Download size={14} />GeoJSON</a>
        <a className="btn" href={dataFile(view, 'kml')} download><Download size={14} />KML</a>
      </div>
    </>
  );
}

export default function SourceDialog({ mine, data, view, start, onClose }: {
  mine: Mine; data: AppData; view: View; start: SourceTab; onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>(start === 'iron' ? 'original' : start);
  return (
    <Modal title={`Source of ${mine.shape === 'point' ? mine.iron_mine : mine.id}`} onClose={onClose}>
      <div className="flex flex-wrap gap-1.5 mb-5">
        {TABS.map((t) => (
          <button
            key={t.id} onClick={() => setTab(t.id)} aria-pressed={tab === t.id}
            className={`h-9 px-3 rounded-lg text-[13px] transition-colors ${tab === t.id ? 'bg-ink text-surface font-medium' : 'bg-surfaceAlt text-ink hover:bg-line'}`}
          >{t.label}</button>
        ))}
      </div>
      {tab === 'original' && <Original mine={mine} data={data} toIron={start === 'iron' && mine.shape === 'outline'} />}
      {tab === 'how' && <How mine={mine} view={view} />}
      {tab === 'current' && <Current mine={mine} data={data} view={view} />}
    </Modal>
  );
}
