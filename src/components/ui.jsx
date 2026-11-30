import { ChevronLeft, ChevronRight } from 'lucide-react';

export const inputCls =
  'min-h-14 w-full rounded-2xl border border-ink/15 bg-paper-card px-4 text-lg placeholder:text-ink/35 dark:border-paper/20 dark:bg-ink-soft dark:placeholder:text-paper/35';
export const btnPrimary =
  'flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-ink px-5 font-semibold text-paper disabled:opacity-70 dark:bg-paper dark:text-ink';
export const btnGhost = 'flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-ink/15 px-4 font-medium dark:border-paper/20';

export function Field({ label, hint, error, htmlFor, children }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="font-semibold">{label}</label>
      {children}
      {hint && !error && <p className="text-sm text-ink/60 dark:text-paper/60">{hint}</p>}
      {error && <p role="alert" className="text-sm text-spend dark:text-spend-bright">{error}</p>}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${checked ? 'bg-gain dark:bg-gain-bright' : 'bg-ink/20 dark:bg-paper/25'}`}
    >
      <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${checked ? 'translate-x-6' : ''}`} />
    </button>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink/20 p-6 text-center dark:border-paper/25">
      <p className="font-display text-lg font-extrabold">{title}</p>
      {children && <p className="mt-1 text-sm text-ink/65 dark:text-paper/65">{children}</p>}
    </div>
  );
}

export function StatCard({ label, value, tone, className = '' }) {
  const color = tone === 'gain' ? 'text-gain dark:text-gain-bright' : tone === 'spend' ? 'text-spend dark:text-spend-bright' : '';
  return (
    <div className={`rounded-3xl border border-ink/10 bg-paper-card p-4 dark:border-paper/10 dark:bg-ink-soft ${className}`}>
      <p className="text-sm text-ink/60 dark:text-paper/60">{label}</p>
      <p className={`mt-1 font-display text-2xl font-extrabold ${color}`}>{value}</p>
    </div>
  );
}

export function PeriodNav({ label, onPrev, onNext, nextDisabled }) {
  const b = 'grid h-11 w-11 place-items-center rounded-full border border-ink/15 disabled:opacity-30 dark:border-paper/20';
  return (
    <div className="flex items-center justify-between gap-3">
      <button type="button" className={b} onClick={onPrev} aria-label="Previous"><ChevronLeft size={20} /></button>
      <p className="font-display text-lg font-extrabold">{label}</p>
      <button type="button" className={b} onClick={onNext} disabled={nextDisabled} aria-label="Next"><ChevronRight size={20} /></button>
    </div>
  );
}
