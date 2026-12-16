/** Separates what a reviewer changed from what the original data says, so the two are never mixed up. */
export default function CardHeading({ title, note, mark = false }: { title: string; note: string; mark?: boolean }) {
  return (
    <div className={`flex flex-wrap items-baseline justify-between gap-x-3 px-4 py-2 border-y border-line ${mark ? 'bg-mark' : 'bg-surfaceAlt'}`}>
      <h3 className="text-[13.5px] font-semibold">{title}</h3>
      <span className="text-[12px] text-muted">{note}</span>
    </div>
  );
}
