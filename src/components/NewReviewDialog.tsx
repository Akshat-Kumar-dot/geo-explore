import { useState } from 'react';
import Modal from './Modal';
import { slugify } from '../lib/reviewFile';

export default function NewReviewDialog({ onCreate, onClose }: { onCreate: (name: string) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await onCreate(name); onClose(); } catch (x) { setError(x instanceof Error ? x.message : String(x)); }
  };
  return (
    <Modal title="New review" onClose={onClose}>
      <form onSubmit={submit}>
        <label className="block text-[13px]">
          Your name
          <input
            value={name} onChange={(e) => setName(e.target.value)} data-first-focus required maxLength={40}
            className="mt-1.5 block h-10 w-full max-w-[320px] rounded-lg bg-surfaceAlt border border-line px-3 text-[14px]"
          />
        </label>
        <p className="mt-3 text-[13px] text-muted">
          Your work is saved in <code>reviews/{slugify(name) || 'your-name'}.json</code>. The original mine data is never changed.
        </p>
        {error && <p role="alert" className="mt-3 rounded-lg bg-mark px-3 py-2 text-[13px]">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button className="btn !bg-ink !text-surface !border-ink">Create review</button>
        </div>
      </form>
    </Modal>
  );
}
