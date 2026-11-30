import { Loader2 } from 'lucide-react';

export default function FullScreenLoader({ label = 'Loading' }) {
  return (
    <div role="status" className="grid min-h-dvh place-items-center">
      <div className="flex items-center gap-3 text-ink/70 dark:text-paper/70">
        <Loader2 className="animate-spin motion-reduce:animate-none" size={22} />
        <span>{label}…</span>
      </div>
    </div>
  );
}
