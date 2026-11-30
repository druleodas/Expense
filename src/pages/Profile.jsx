import { useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Trash2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { currentMonthIST, formatMonthId, isMonthId } from '../lib/dates';
import { formatPaise, parseRupeesToPaise } from '../lib/money';
import { incomeHistory } from '../lib/stats';
import { REMINDERS } from '../lib/reminders';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { useUi } from '../context/UiContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { Field, Toggle, btnGhost, btnPrimary, inputCls } from '../components/ui';

const STATUSES = [['student', 'Student'], ['employed', 'Employed'], ['self-employed', 'Self-employed'], ['other', 'Other']];
const GENDERS = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];
const card = 'flex flex-col gap-4 rounded-3xl border border-ink/10 bg-paper-card p-5 dark:border-paper/10 dark:bg-ink-soft';

function Details() {
  const { user, profile } = useAuth();
  const { toast } = useUi();
  const [f, setF] = useState({ fullName: profile.fullName || '', nickname: profile.nickname || '', gender: profile.gender || '', employmentStatus: profile.employmentStatus || 'other' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    if (!f.fullName.trim() || !f.nickname.trim()) return setErr('Name and nickname cannot be empty.');
    setErr(''); setBusy(true);
    try {
      // Only profile fields change. Salary and expense history are never touched here.
      await updateDoc(doc(db, 'users', user.uid), { ...f, fullName: f.fullName.trim(), nickname: f.nickname.trim(), updatedAt: serverTimestamp() });
      toast('Profile updated');
    } catch { setErr('Could not save. Check your connection and try again.'); }
    setBusy(false);
  }
  return (
    <form onSubmit={save} className={card} noValidate>
      <div className="flex items-center gap-4">
        {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-16 w-16 rounded-full object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-full bg-ink font-display text-2xl font-extrabold text-paper dark:bg-paper dark:text-ink">{(f.nickname || '?').charAt(0).toUpperCase()}</span>}
        <div className="min-w-0"><p className="truncate font-display text-xl font-extrabold">{profile.fullName}</p><p className="truncate text-sm text-ink/60 dark:text-paper/60">{profile.email}</p></div>
      </div>
      <Field label="Full name" htmlFor="p-name"><input id="p-name" maxLength={80} className={inputCls} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
      <Field label="Nickname" htmlFor="p-nick"><input id="p-nick" maxLength={40} className={inputCls} value={f.nickname} onChange={(e) => setF({ ...f, nickname: e.target.value })} /></Field>
      <Field label="Employment status" htmlFor="p-emp"><select id="p-emp" className={inputCls} value={f.employmentStatus} onChange={(e) => setF({ ...f, employmentStatus: e.target.value })}>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      <Field label="Gender (optional)" htmlFor="p-gender"><select id="p-gender" className={inputCls} value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })}><option value="">Skip</option>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select></Field>
      {err && <p role="alert" className="text-sm text-spend dark:text-spend-bright">{err}</p>}
      <button type="submit" className={btnPrimary} disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
    </form>
  );
}

function Salary() {
  const { user } = useAuth();
  const { salaries, incentives, incomeFor } = useData();
  const { toast } = useUi();
  const cur = currentMonthIST();
  const latest = salaries.reduce((a, s) => (s.id > a ? s.id : a), '');
  const now = incomeFor(cur);
  const [amount, setAmount] = useState('');
  const [month, setMonth] = useState('');
  const [inc, setInc] = useState(now.incentiveEnabled);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);

  async function revise(e) {
    e.preventDefault();
    const paise = parseRupeesToPaise(amount);
    if (paise === null) return setErr('Enter the new monthly salary in rupees.');
    if (!isMonthId(month)) return setErr('Choose the month the new salary starts.');
    if (latest && month <= latest) return setErr(`Saved months can't be changed. Choose a month after ${formatMonthId(latest)}.`);
    setErr(''); setBusy(true);
    try {
      await setDoc(doc(db, 'users', user.uid, 'salaryHistory', month), { baseSalary: paise, incentiveEnabled: inc, applicableMonth: month, createdAt: serverTimestamp() });
      toast('New salary saved', `${formatPaise(paise)} from ${formatMonthId(month)}. Earlier months keep their salary.`);
      setAmount(''); setMonth('');
    } catch { setErr('Could not save. That month may already have a salary, or you are offline.'); }
    setBusy(false);
  }

  async function removeIncentive() {
    const id = removing.id; setRemoving(null);
    deleteDoc(doc(db, 'users', user.uid, 'incentives', id)).catch(() => toast('Could not delete that incentive'));
  }

  const history = incomeHistory(salaries, incentives, cur);
  return (
    <section className={card} aria-label="Salary and income">
      <h2 className="font-display text-xl font-extrabold">Salary and income</h2>
      <p>{now.hasSalary ? <>Current base salary: <strong>{formatPaise(now.base)}</strong> a month</> : 'No salary saved yet.'}</p>
      <form onSubmit={revise} className="flex flex-col gap-4 rounded-2xl bg-ink/5 p-4 dark:bg-paper/10" noValidate>
        <p className="font-semibold">Revise salary from a future month</p>
        <Field label="New monthly salary (₹)" htmlFor="s-amt"><input id="s-amt" inputMode="decimal" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="Starts from" htmlFor="s-month" hint="Earlier months keep their original salary."><input id="s-month" type="month" min={latest || undefined} className={inputCls} value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
        <div className="flex items-center justify-between gap-4"><span className="font-semibold">I receive incentives or bonuses</span><Toggle checked={inc} onChange={setInc} label="Receives incentives" /></div>
        {err && <p role="alert" className="text-sm text-spend dark:text-spend-bright">{err}</p>}
        <button type="submit" className={btnPrimary} disabled={busy}>{busy ? 'Saving…' : 'Save new salary'}</button>
      </form>

      <h3 className="font-semibold">Monthly income history</h3>
      {history.length === 0 ? <p className="text-sm text-ink/65 dark:text-paper/65">Your history appears here once a salary is saved.</p> : (
        <div className="overflow-x-auto"><table className="w-full min-w-[22rem] text-left text-sm">
          <thead className="text-ink/60 dark:text-paper/60"><tr><th className="py-2 font-medium">Month</th><th className="font-medium">Base</th><th className="font-medium">Incentive</th><th className="text-right font-medium">Total</th></tr></thead>
          <tbody>{history.map((r) => <tr key={r.month} className="border-t border-ink/10 dark:border-paper/10"><td className="py-2">{formatMonthId(r.month)}</td><td>{formatPaise(r.base)}</td><td>{formatPaise(r.incentives)}</td><td className="text-right font-semibold">{formatPaise(r.total)}</td></tr>)}</tbody>
        </table></div>
      )}

      {incentives.length > 0 && (
        <>
          <h3 className="font-semibold">Incentive entries</h3>
          <ul className="flex flex-col gap-1 text-sm">
            {[...incentives].sort((a, b) => b.timestamp - a.timestamp).map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2"><span className="truncate">{formatMonthId(i.applicableMonth)}{i.description ? `, ${i.description}` : ''}</span><span className="flex items-center gap-1 font-semibold">{formatPaise(i.amount)}<button type="button" aria-label="Delete incentive" onClick={() => setRemoving(i)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5 dark:hover:bg-paper/10"><Trash2 size={16} /></button></span></li>
            ))}
          </ul>
        </>
      )}
      <ConfirmDialog open={!!removing} title="Delete this incentive?" body={removing ? `${formatPaise(removing.amount)} for ${formatMonthId(removing.applicableMonth)}. Your base salary is not affected.` : ''} onConfirm={removeIncentive} onClose={() => setRemoving(null)} />
    </section>
  );
}

function Notifications() {
  const { settings, savePrefs } = useData();
  const { toast } = useUi();
  const supported = typeof Notification !== 'undefined';
  const [perm, setPerm] = useState(supported ? Notification.permission : 'unsupported');
  const times = settings.reminderTimes || [];
  const save = (patch) => savePrefs(patch).catch(() => toast('Could not save that setting', 'Check your connection.'));

  async function master(on) {
    if (on && supported && Notification.permission === 'default') setPerm(await Notification.requestPermission());
    save({ notificationsEnabled: on, ...(on && times.length === 0 ? { reminderTimes: REMINDERS.map((r) => r.time) } : {}) });
  }
  const flip = (t) => save({ reminderTimes: times.includes(t) ? times.filter((x) => x !== t) : [...times, t].sort() });

  return (
    <section className={card} aria-label="Reminders">
      <div className="flex items-center justify-between gap-4"><h2 className="font-display text-xl font-extrabold">Reminders</h2><Toggle checked={settings.notificationsEnabled} onChange={master} label="Daily reminders" /></div>
      {settings.notificationsEnabled && (
        <ul className="flex flex-col gap-3">{REMINDERS.map((r) => (
          <li key={r.time} className="flex items-center justify-between gap-4"><span><span className="font-semibold">{r.label}</span> <span className="text-sm text-ink/60 dark:text-paper/60">IST</span></span><Toggle checked={times.includes(r.time)} onChange={() => flip(r.time)} label={`${r.label} reminder`} /></li>
        ))}</ul>
      )}
      <p className="text-sm text-ink/65 dark:text-paper/65">Reminders appear while D₹-Leo is open or installed and running. They can't reach you when the app is fully closed until a server-side scheduler is added.</p>
      {settings.notificationsEnabled && perm === 'denied' && <p className="text-sm text-spend dark:text-spend-bright">Browser notifications are blocked, so reminders show inside the app only. Allow notifications in your browser's site settings to get them outside it.</p>}
      {perm === 'unsupported' && <p className="text-sm">This browser doesn't support notifications, so reminders show inside the app only.</p>}
    </section>
  );
}

export default function Profile() {
  const { user, signOut, deleteAccount } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useUi();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try { await deleteAccount(); } catch (e) {
      setBusy(false); setConfirming(false);
      toast('Account not deleted', e.code === 'auth/popup-closed-by-user' ? 'Confirm with Google to delete your account.' : 'Something went wrong. Nothing else was changed.', 7000);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-extrabold">Profile</h1>
      <Details />
      <Salary />
      <Notifications />
      <section className={card} aria-label="Preferences">
        <h2 className="font-display text-xl font-extrabold">Preferences</h2>
        <Field label="Currency (Can't change)" htmlFor="cur"><select id="cur" className={inputCls} disabled value="INR"><option value="INR">Indian Rupee (₹)</option></select></Field>
        <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-3">
          {['light', 'dark'].map((t) => <button key={t} type="button" role="radio" aria-checked={theme === t} onClick={() => setTheme(t)} className={`min-h-12 rounded-2xl border font-medium capitalize ${theme === t ? 'border-ink bg-ink text-paper dark:border-paper dark:bg-paper dark:text-ink' : 'border-ink/15 dark:border-paper/20'}`}>{t}</button>)}
        </div>
      </section>
      <button type="button" onClick={signOut} className={btnGhost}>Sign out</button>
      <button type="button" onClick={() => { setTyped(''); setConfirming(true); }} className="min-h-12 text-sm text-spend underline underline-offset-4 dark:text-spend-bright">Delete my account and data</button>

      <ConfirmDialog open={confirming} busy={busy} title="Delete your account?" confirmLabel="Delete everything"
        body="This permanently deletes your profile, salary history, incentives and every expense. It cannot be undone. Google will ask you to confirm it's you."
        onConfirm={() => typed === 'DELETE' && remove()} onClose={() => !busy && setConfirming(false)}>
        <Field label="Type DELETE to continue" htmlFor="del"><input id="del" className={`${inputCls} mt-3`} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" /></Field>
      </ConfirmDialog>
    </div>
  );
}
