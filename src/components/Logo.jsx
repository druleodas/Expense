export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        aria-hidden="true"
        className="grid h-9 w-9 place-items-center rounded-xl bg-ink font-display text-xl font-extrabold text-paper dark:bg-paper dark:text-ink"
      >
        ₹
      </span>
      <span className="font-display text-xl font-extrabold tracking-tight">D₹-Leo</span>
    </span>
  );
}
