import { Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';

// Decorative illustration only. These are never saved or mixed with real records.
const SLIPS = [
  { reason: 'Bus ticket', amount: 25, time: '8:42 AM' },
  { reason: 'Lunch', amount: 120, time: '1:04 PM' },
  { reason: 'Notebook', amount: 60, time: '4:30 PM' },
  { reason: 'Recharge', amount: 239, time: '9:15 PM' },
];

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

function Passbook() {
  const total = SLIPS.reduce((sum, s) => sum + s.amount, 0);
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-ink/10 bg-paper-card shadow-[0_18px_40px_-24px_rgba(11,22,36,.45)] dark:border-paper/10 dark:bg-ink-soft"
    >
      <div className="absolute inset-y-0 left-9 w-px bg-spend/60 dark:bg-spend-bright/50" />
      <div className="flex h-12 items-center justify-between pl-14 pr-5 text-sm text-ink/60 dark:text-paper/60">
        <span>Example-Today</span>
        <span>Spent ₹{total}</span>
      </div>
      <div className="ledger">
        {SLIPS.map((s, i) => (
          <div
            key={s.reason}
            className="flex h-12 animate-stamp items-center justify-between pl-14 pr-5 motion-reduce:animate-none"
            style={{ animationDelay: `${300 + i * 260}ms` }}
          >
            <span className="font-medium">
              {s.reason}
              <span className="ml-3 text-sm font-normal text-ink/50 dark:text-paper/50">{s.time}</span>
            </span>
            <span className="font-display text-lg font-extrabold text-spend dark:text-spend-bright">₹{s.amount}</span>
          </div>
        ))}
        <div className="h-12" />
      </div>
    </div>
  );
}

export default function Landing() {
  const { signInWithGoogle, signingIn, authError } = useAuth();

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 pb-10 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8">
      <header className="flex items-center justify-between py-2">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[1.1fr_.9fr] lg:gap-16">
        <section>
          <h1 className="font-display text-[2.9rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
            Your money.
            <br />
            Your control.
            <br />
            Your future.
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ink/75 dark:text-paper/75">
            D₹-Leo shows you where your money goes. Add what you spent in two boxes, a reason and an amount. We keep the
            date, the time and the totals.
          </p>

          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={signingIn}
            className="mt-8 flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-ink px-6 font-semibold text-paper transition active:scale-[.99] disabled:opacity-70 dark:bg-paper dark:text-ink sm:w-auto sm:min-w-72"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white">
              {signingIn ? <Loader2 size={18} className="animate-spin text-ink motion-reduce:animate-none" /> : <GoogleMark />}
            </span>
            {signingIn ? 'Opening Google…' : 'Continue with Google'}
          </button>

          {authError && (
            <p role="alert" className="mt-4 max-w-md rounded-xl bg-spend/10 px-4 py-3 text-sm text-spend dark:text-spend-bright">
              {authError}
            </p>
          )}

          <p className="mt-5 flex max-w-md items-start gap-2 text-sm text-ink/60 dark:text-paper/60">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-gain dark:text-gain-bright" />
            Your records belong to your Google account and only you can read them. We never see your Google password.
          </p>
          <p className="mt-5 flex max-w-md items-start gap-2 text-sm text-ink/60 dark:text-paper/60">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-gain dark:text-gain-bright" />
            This application was developed by Mr. Chandru BE
          </p>
        </section>

        <Passbook />
      </main>
    </div>
  );
}
