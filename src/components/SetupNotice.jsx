import Logo from './Logo';

export default function SetupNotice() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-5 px-6 py-10">
      <Logo />
      <h1 className="font-display text-3xl font-extrabold">Connect your Firebase project</h1>
      <p className="text-ink/75 dark:text-paper/75">
        D₹-Leo can't find your Firebase settings yet. Copy <code className="font-semibold">.env.example</code> to{' '}
        <code className="font-semibold">.env</code>, paste in your web app's values, then restart{' '}
        <code className="font-semibold">npm run dev</code>.
      </p>
      <p className="text-sm text-ink/60 dark:text-paper/60">
        Firebase Console → Project settings → Your apps → Web app → SDK setup and configuration.
      </p>
    </main>
  );
}
