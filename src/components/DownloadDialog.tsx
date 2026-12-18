import { useState } from 'react';
import { Download, ExternalLink } from 'lucide-react';
import Modal from './Modal';
import { downloadOutlines, type Outline } from '../lib/outlines';
import { downloadReview, everySite, siteOf, type Review } from '../lib/reviews';
import { SOURCES, VIEWS, dataFile, gemFile, localFile, num, type AppData, type View } from '../lib/data';

const FORMATS = [
  { ext: 'csv', label: 'CSV' },
  { ext: 'geojson', label: 'GeoJSON' },
  { ext: 'kml', label: 'KML' },
] as const;

export default function DownloadDialog({ data, reviews, outlinesOf, onClose }: {
  data: AppData; reviews: Review[]; outlinesOf: (slug: string) => Outline[]; onClose: () => void;
}) {
  const [everything, setEverything] = useState(false);
  const sites = everySite(data.all, data.iron);
  const drawn = reviews.map((r) => ({ review: r, outlines: outlinesOf(r.slug) })).filter((d) => d.outlines.length > 0);
  return (
    <Modal title="Download data" onClose={onClose}>
      <h3 className="text-[14px] font-semibold">Reviewed data, for training</h3>
      <p className="mt-1 text-[13px] text-muted">
        One file per person, with the label, tags and note for each site. GeoJSON also has the outlines.
      </p>
      {reviews.length > 0 ? (
        <>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {reviews.map((r) => {
              const done = sites.filter((f) => siteOf(r, f.properties.id).status === 'reviewed').length;
              const empty = !everything && !done;
              return (
                <li key={r.slug} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                  <div className="min-w-0">
                    <div className="text-[14px]">{r.name}</div>
                    <div className="text-[12.5px] text-muted num">{num(done)} of {num(sites.length)} sites reviewed</div>
                  </div>
                  <div className="flex gap-2">
                    {(['csv', 'geojson'] as const).map((kind) => (
                      <button
                        key={kind} disabled={empty} onClick={() => downloadReview(r, sites, kind, !everything)}
                        aria-label={`${r.name}'s review, ${kind === 'csv' ? 'CSV' : 'GeoJSON'}`} className="btn disabled:opacity-50 disabled:pointer-events-none"
                      ><Download size={14} />{kind === 'csv' ? 'CSV' : 'GeoJSON'}</button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
          <label className="mt-2.5 flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={everything} onChange={(e) => setEverything(e.target.checked)} className="w-4 h-4" />
            Include sites that are not reviewed yet or need another check
          </label>
        </>
      ) : <p className="mt-2 text-[13px]">There are no reviews yet.</p>}

      <h3 className="mt-6 text-[14px] font-semibold">Drawn outlines</h3>
      <p className="mt-1 text-[13px] text-muted">
        The outlines drawn here, with their tags and the Sentinel-2 image each one matches. Train on that same image.
        The pixel version is made of the 10 m Sentinel-2 squares whose middle is inside the outline: exactly what the model learns.
      </p>
      {drawn.length > 0 ? (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {drawn.map(({ review: r, outlines }) => (
            <li key={r.slug} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
              <div className="min-w-0">
                <div className="text-[14px]">{r.name}</div>
                <div className="text-[12.5px] text-muted num">{num(outlines.length)} {outlines.length === 1 ? 'outline' : 'outlines'}, {num(outlines.filter((o) => o.properties.sentinel_id).length)} checked on Sentinel-2</div>
              </div>
              <div className="flex flex-col gap-1.5">
                {[false, true].map((pixels) => (
                  <div key={String(pixels)} className="flex items-center justify-end gap-2">
                    <span className="text-[12px] text-muted">{pixels ? 'Pixel version' : 'As drawn'}</span>
                    {FORMATS.map((f) => (
                      <button key={f.ext} onClick={() => downloadOutlines(r, outlines, sites, f.ext, pixels)} aria-label={`${r.name}'s outlines${pixels ? ', pixel version' : ''}, ${f.label}`} className="btn"><Download size={14} />{f.label}</button>
                    ))}
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-[13px]">Nobody has drawn an outline yet.</p>}

      <h3 className="mt-6 text-[14px] font-semibold">Original map data</h3>
      <p className="mt-1 text-[13px] text-muted">
        CSV opens in Excel, GeoJSON in QGIS or Python, and KML in Google Earth.
      </p>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {(['all', 'iron'] as View[]).map((v) => (
          <li key={v} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
            <div className="min-w-0">
              <div className="text-[14px]">{VIEWS[v].title}</div>
              <div className="text-[12.5px] text-muted num">
                {v === 'all'
                  ? `${num(data.all.features.length)} outlines`
                  : `${data.iron.features.filter((f) => f.properties.shape === 'outline').length} outlines and ${data.iron.features.filter((f) => f.properties.shape === 'point').length} mines with no outline`}
              </div>
            </div>
            <div className="flex gap-2">
              {FORMATS.map((f) => (
                <a key={f.ext} className="btn" href={dataFile(v, f.ext)} download aria-label={`${VIEWS[v].title}, ${f.label}`}>
                  <Download size={14} />{f.label}
                </a>
              ))}
            </div>
          </li>
        ))}
        <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <div className="min-w-0">
            <div className="text-[14px]">All GEM iron mines, with coordinates</div>
            <div className="text-[12.5px] text-muted num">{num(data.gem.features.length)} mines worldwide, {data.gem.features.filter((f) => f.properties.country === 'India').length} in India</div>
          </div>
          <div className="flex gap-2">
            {FORMATS.map((f) => <a key={f.ext} className="btn" href={gemFile(f.ext)} download aria-label={`All GEM iron mines, ${f.label}`}><Download size={14} />{f.label}</a>)}
          </div>
        </li>
      </ul>

      <h3 className="mt-6 text-[14px] font-semibold">Original sources</h3>
      <p className="mt-1 text-[13px] text-muted">The untouched files this data was made from. Credit them if you publish.</p>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {Object.values(SOURCES).map((s) => {
          const file = localFile(s.local);
          return (
            <li key={s.name} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1 basis-[300px]">
                <div className="text-[14px]">{s.name}</div>
                <div className="text-[12.5px] text-muted">{s.gives}. Licence: {s.licence}</div>
              </div>
              <div className="flex gap-2">
                {file && <a className="btn" href={file.href} download={file.name}><Download size={14} />{file.size}</a>}
                <a className="btn" href={s.page} target="_blank" rel="noreferrer"><ExternalLink size={14} />{s.pageLabel}</a>
              </div>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
