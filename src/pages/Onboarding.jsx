import { useState } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { ArrowLeft, Briefcase, GraduationCap, Loader2, MoreHorizontal, Store } from 'lucide-react';
import { db } from '../lib/firebase';
import { currentMonthIST, formatMonthId, isMonthId } from '../lib/dates';
import { formatPaise, parseRupeesToPaise } from '../lib/money';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';

const STATUSES = [
  { id: 'student', label: 'Student', icon: GraduationCap },
  { id: 'employed', label: 'Employed', icon: Briefcase },
  { id: 'self-employed', label: 'Self-employed', icon: Store },
  { id: 'other', label: 'Other', icon: MoreHorizontal },
];
const GENDERS = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];
const STEP_TITLES = ['About you', 'Your income', 'Incentives'];

const inputCls =
  'min-h-14 w-full rounded-2xl border border-ink/15 bg-paper-card px-4 text-lg placeholder:text-ink/35 dark:border-paper/20 dark:bg-ink-soft dark:placeholder:text-paper/35';

function Field({ label, hint, error, htmlFor, children }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="font-semibold">{label}</label>
      {children}
      {hint && !error && <p className="text-sm text-ink/60 dark:text-paper/60">{hint}</p>}
      {error && <p role="alert" className="text-sm text-spend dark:text-spend-bright">{error}</p>}
    </div>
  );
}

export default function Onboarding() {
  const { user, profile, signOut } = useAuth();
  const { theme } = useTheme();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    fullName: profile?.fullName || '',
    nickname: profile?.nickname || '',
    gender: '',
    status: '',
    salary: '',
    month: currentMonthIST(),
    incentives: false,
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const paise = parseRupeesToPaise(form.salary);

  function validate(s) {
    const e = {};
    if (s === 0) {
      if (!form.fullName.trim()) e.fullName = 'Enter your full name.';
      else if (form.fullName.trim().length > 80) e.fullName = 'Keep your name under 80 characters.';
      if (!form.nickname.trim()) e.nickname = 'Enter the name we should call you.';
      else if (form.nickname.trim().length > 40) e.nickname = 'Keep your nickname under 40 characters.';
    }
    if (s === 1) {
      if (!form.status) e.status = 'Choose the option that fits you best.';
      if (paise === null) e.salary = 'Enter a number in rupees, for example 25000.';
      if (!isMonthId(form.month)) e.month = 'Choose the month this income starts.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  const next = () => validate(step) && setStep(step + 1);
  const back = () => { setErrors({}); setSubmitError(''); setStep(step - 1); };

  async function finish() {
    if (busy || !validate(0) || !validate(1)) return;
    setBusy(true);
    setSubmitError('');
    try {
      const userRef = doc(db, 'users', user.uid);
      const batch = writeBatch(db);
      batch.update(userRef, {
        fullName: form.fullName.trim(),
        nickname: form.nickname.trim(),
        gender: form.gender,
        employmentStatus: form.status,
        onboardingCompleted: true,
        updatedAt: serverTimestamp(),
      });
      // First month's salary record. Saved months are never edited; revisions go to a later month.
      batch.set(doc(userRef, 'salaryHistory', form.month), {
        baseSalary: paise,
        incentiveEnabled: form.incentives,
        applicableMonth: form.month,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(userRef, 'settings', 'preferences'), {
        currency: 'INR',
        theme,
        notificationsEnabled: false,
        reminderTimes: [],
        timezone: 'Asia/Kolkata',
      });
      await batch.commit(); // the profile listener then sends you to the dashboard
    } catch {
      setSubmitError('We could not save your setup. Check your connection and try again.');
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pb-8 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between py-2">
        <Logo />
        <ThemeToggle />
      </header>

      <div className="mt-4">
        <div
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={step + 1}
          aria-label={`Step ${step + 1} of 3: ${STEP_TITLES[step]}`}
          className="flex gap-2"
        >
          {STEP_TITLES.map((t, i) => (
            <span key={t} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-gain dark:bg-gain-bright' : 'bg-ink/10 dark:bg-paper/15'}`} />
          ))}
        </div>
        <p className="mt-2 text-sm text-ink/60 dark:text-paper/60">Step {step + 1} of 3</p>
      </div>

      <main className="mt-6 flex flex-1 flex-col gap-6">
        <h1 className="font-display text-3xl font-extrabold">{STEP_TITLES[step]}</h1>

        {step === 0 && (
          <>
            <div className="flex items-center gap-4">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-16 w-16 rounded-full object-cover" />
              ) : (
                <span className="grid h-16 w-16 place-items-center rounded-full bg-ink font-display text-2xl font-extrabold text-paper dark:bg-paper dark:text-ink">
                  {(form.nickname || form.fullName || '?').charAt(0).toUpperCase()}
                </span>
              )}
              <p className="text-sm text-ink/70 dark:text-paper/70">We use your Google photo. You can change it later in Profile.</p>
            </div>
            <Field label="Full name" htmlFor="fullName" error={errors.fullName}>
              <input id="fullName" className={inputCls} autoComplete="name" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
            </Field>
            <Field label="Nickname" htmlFor="nickname" hint="This is how we greet you on the home screen." error={errors.nickname}>
              <input id="nickname" className={inputCls} autoComplete="nickname" value={form.nickname} onChange={(e) => set('nickname', e.target.value)} />
            </Field>
            <Field label="Gender (optional)" htmlFor="gender">
              <select id="gender" className={inputCls} value={form.gender} onChange={(e) => set('gender', e.target.value)}>
                <option value="">Skip</option>
                {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <Field label="What best describes you right now?" error={errors.status}>
              <div role="radiogroup" aria-label="Employment status" className="grid grid-cols-2 gap-3">
                {STATUSES.map(({ id, label, icon: Icon }) => {
                  const on = form.status === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => set('status', id)}
                      className={`flex min-h-14 items-center gap-3 rounded-2xl border px-4 text-left font-medium transition-colors ${
                        on
                          ? 'border-ink bg-ink text-paper dark:border-paper dark:bg-paper dark:text-ink'
                          : 'border-ink/15 bg-paper-card dark:border-paper/20 dark:bg-ink-soft'
                      }`}
                    >
                      <Icon size={20} aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field label="Monthly salary or income" htmlFor="salary" hint="Your fixed amount before any incentive. Students can enter an allowance, or 0." error={errors.salary}>
              <div className="relative">
                <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-ink/60 dark:text-paper/60">₹</span>
                <input id="salary" className={`${inputCls} pl-10`} inputMode="decimal" placeholder="25000" value={form.salary} onChange={(e) => set('salary', e.target.value)} />
              </div>
            </Field>
            <Field label="Applies from" htmlFor="month" hint="The first month this income counts for." error={errors.month}>
              <input id="month" type="month" className={inputCls} value={form.month} onChange={(e) => set('month', e.target.value)} />
            </Field>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-ink/15 bg-paper-card p-4 dark:border-paper/20 dark:bg-ink-soft">
              <div>
                <p id="inc-label" className="font-semibold">Do you receive additional incentives or bonuses from your organization?</p>
                <p className="mt-1 text-sm text-ink/60 dark:text-paper/60">Incentives are tracked separately. Your base salary never changes when you add one.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.incentives}
                aria-labelledby="inc-label"
                onClick={() => set('incentives', !form.incentives)}
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${form.incentives ? 'bg-gain dark:bg-gain-bright' : 'bg-ink/20 dark:bg-paper/25'}`}
              >
                <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${form.incentives ? 'translate-x-6' : ''}`} />
              </button>
            </div>

            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-2xl bg-ink/5 p-4 text-sm dark:bg-paper/10">
              <dt className="text-ink/60 dark:text-paper/60">Name</dt><dd className="font-medium">{form.fullName.trim()} ({form.nickname.trim()})</dd>
              <dt className="text-ink/60 dark:text-paper/60">Base salary</dt><dd className="font-medium">{formatPaise(paise ?? 0)} a month</dd>
              <dt className="text-ink/60 dark:text-paper/60">From</dt><dd className="font-medium">{isMonthId(form.month) ? formatMonthId(form.month) : '-'}</dd>
              <dt className="text-ink/60 dark:text-paper/60">Incentives</dt><dd className="font-medium">{form.incentives ? 'Yes, added separately' : 'No'}</dd>
            </dl>
            {submitError && <p role="alert" className="text-sm text-spend dark:text-spend-bright">{submitError}</p>}
          </>
        )}

        <div className="mt-auto flex items-center gap-3 pt-2">
          {step > 0 && (
            <button type="button" onClick={back} disabled={busy} aria-label="Go back" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-ink/15 dark:border-paper/20">
              <ArrowLeft size={20} />
            </button>
          )}
          <button
            type="button"
            onClick={step < 2 ? next : finish}
            disabled={busy}
            className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-ink font-semibold text-paper disabled:opacity-70 dark:bg-paper dark:text-ink"
          >
            {busy && <Loader2 size={18} className="animate-spin motion-reduce:animate-none" />}
            {step < 2 ? 'Continue' : busy ? 'Saving…' : 'Finish setup'}
          </button>
        </div>
        <button type="button" onClick={signOut} className="min-h-11 self-center text-sm underline underline-offset-4">Sign out</button>
      </main>
    </div>
  );
}
