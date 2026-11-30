import { useEffect, useRef, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { istParts } from '../lib/dates';
import { formatPaise, parseRupeesToPaise } from '../lib/money';
import { CATEGORIES } from '../lib/reminders';
import { useAuth } from '../context/AuthContext';
import { useUi } from '../context/UiContext';
import Sheet from './Sheet';
import { Field, btnPrimary, inputCls } from './ui';

// Two boxes only: reason and amount. Date, time, month and year are captured automatically.
export default function AddSpendSheet({ open, onClose }) {
  const { user } = useAuth();
  const { toast } = useUi();
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [errors, setErrors] = useState({});
  const saving = useRef(false);

  useEffect(() => { if (open) { setReason(''); setAmount(''); setCategory(''); setErrors({}); saving.current = false; } }, [open]);

  function submit(e) {
    e.preventDefault();
    if (saving.current) return; // blocks double taps
    const paise = parseRupeesToPaise(amount);
    const r = reason.trim();
    const errs = {};
    if (!r) errs.reason = 'Tell us what you spent on.';
    if (paise === null || paise <= 0) errs.amount = 'Enter an amount above 0, for example 120.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    saving.current = true;
    const t = istParts();
    addDoc(collection(db, 'users', user.uid, 'expenses'), {
      reason: r, amount: paise, ...(category ? { category } : {}),
      timestamp: serverTimestamp(), date: t.date, month: t.month, year: t.year,
    }).catch(() => toast('Could not save that expense', 'Check your connection and add it again.', 6000));
    toast('Expense added successfully!', `${formatPaise(paise)} spent on ${r}.`);
    onClose();
  }

  function pick(c) {
    setCategory(c);
    if (!reason.trim() || CATEGORIES.includes(reason)) setReason(c);
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add spend">
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Reason" htmlFor="reason" hint="What did you spend money on?" error={errors.reason}>
          <input id="reason" autoFocus maxLength={120} className={inputCls} placeholder="Lunch" value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <Field label="Amount" htmlFor="amount" hint="How much did you spend?" error={errors.amount}>
          <div className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-ink/60 dark:text-paper/60">₹</span>
            <input id="amount" inputMode="decimal" className={`${inputCls} pl-10`} placeholder="120" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
        </Field>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested reasons">
          {CATEGORIES.map((c) => (
            <button key={c} type="button" onClick={() => pick(c)} aria-pressed={category === c}
              className={`min-h-10 rounded-full border px-4 text-sm font-medium ${category === c ? 'border-ink bg-ink text-paper dark:border-paper dark:bg-paper dark:text-ink' : 'border-ink/15 dark:border-paper/20'}`}>
              {c}
            </button>
          ))}
        </div>
        <button type="submit" className={btnPrimary}>Save expense</button>
      </form>
    </Sheet>
  );
}
