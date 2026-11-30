import Sheet from './Sheet';
import { btnGhost } from './ui';

export default function ConfirmDialog({ open, title, body, confirmLabel = 'Delete', busy, onConfirm, onClose, children }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-ink/75 dark:text-paper/75">{body}</p>
      {children}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
        <button type="button" onClick={onConfirm} disabled={busy} className="min-h-12 rounded-2xl bg-spend font-semibold text-white disabled:opacity-60">{busy ? 'Please wait…' : confirmLabel}</button>
      </div>
    </Sheet>
  );
}
