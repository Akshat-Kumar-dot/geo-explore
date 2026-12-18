import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

/** A native dialog: Escape, focus trapping and the backdrop come with the browser. */
export default function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Layout effect: the dialog must be open before its contents scroll themselves into view.
  useLayoutEffect(() => {
    const d = ref.current;
    d?.showModal();
    d?.querySelector<HTMLElement>('[data-first-focus]')?.focus();
    return () => d?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="m-auto p-0 w-[min(820px,calc(100vw-24px))] max-h-[min(760px,calc(100dvh-24px))] rounded-xl bg-surface text-ink shadow-float overflow-hidden"
    >
      <div className="flex flex-col max-h-[min(760px,calc(100dvh-24px))]">
        <header className="flex items-center justify-between gap-3 pl-5 pr-3 py-3 border-b border-line">
          <h2 className="text-[16px] font-semibold break-words min-w-0">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="btn !px-2 !border-transparent shrink-0"><X size={18} /></button>
        </header>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </dialog>
  );
}
