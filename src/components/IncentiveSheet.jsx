import { useEffect, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { formatMonthId, isMonthId } from '../lib/dates';
import { formatPaise, parseRupeesToPaise } from '../lib/money';
import { useAuth } from '../context/AuthContext';
import { useUi } from '../context/UiContext';
import Sheet from './Sheet';
import { Field, btnPrimary, inputCls } from './ui';

// Adds a separate incentive entry. The base salary record is never touched.
export default function IncentiveSheet({ open, month, onClose }) {
  const { user } = useAuth();
  const { toast } = useUi();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [m, setM] = useState(month);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) { setAmount(''); setNote(''); setM(month); setErrors({}); setBusy(false); } }, [open, month]);

  function save(e) {
    e.preventDefault();
    const paise = parseRupeesToPaise(amount);
    const errs = {};
    if (paise === null || paise <= 0) errs.amount = 'Enter an amount above 0.';
    if (!isMonthId(m)) errs.month = 'Choose a month.';
    setErrors(errs);
    if (Object.keys(errs).length || busy) return;
    setBusy(true);
    addDoc(collection(db, 'users', user.uid, 'incentives'), {
      amount: paise, description: note.trim(), timestamp: serverTimestamp(), applicableMonth: m,
    }).catch(() => toast('Could not save that incentive', 'Check your connection and try again.', 6000));
    toast('Incentive added', `${formatPaise(paise)} for ${formatMonthId(m)}. Your base salary is unchanged.`);
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add incentive">
      <form onSubmit={save} className="flex flex-col gap-4" noValidate>
        <Field label="Incentive amount (₹)" htmlFor="i-amount" error={errors.amount}>
          <input id="i-amount" autoFocus inputMode="decimal" className={inputCls} placeholder="2000" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Note (optional)" htmlFor="i-note">
          <input id="i-note" maxLength={100} className={inputCls} placeholder="Performance bonus" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <Field label="For month" htmlFor="i-month" error={errors.month}>
          <input id="i-month" type="month" className={inputCls} value={m} onChange={(e) => setM(e.target.value)} />
        </Field>
        <button type="submit" className={btnPrimary} disabled={busy}>Save incentive</button>
      </form>
    </Sheet>
  );
}
