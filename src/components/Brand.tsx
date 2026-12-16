export default function Brand() {
  return (
    <div className="flex items-center gap-2 shrink-0">
      <svg width="34" height="22" viewBox="16 14 62 36" className="brand-mark" aria-hidden="true">
        <path className="facet-mid" d="M20 48 L43 17 L69 48 L58 48 L43 29 L31 48 Z" fill="#3e7480" />
        <path className="facet-dark" d="M31 48 L43 30 L51 41 L47 47 L43 41 L39 48 Z" fill="#1f3341" />
        <path className="facet-light" d="M52 48 L61 33 L75 48 Z" fill="#5d8e98" />
      </svg>
      <span className="text-[15px] font-bold tracking-[-0.01em]">GeoExplore</span>
    </div>
  );
}
