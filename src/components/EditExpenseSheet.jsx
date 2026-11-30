import { useEffect, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { parseRupeesToPaise } from '../lib/money';
import { useAuth } from '../context/AuthContext';
import { useUi } from '../context/UiContext';
import Sheet from './Sheet';
import { Field, btnPrimary, inputCls } from './ui';

export default function EditExpenseSheet({ expense, onClose }) {
  const { user } = useAuth();
  const { toast } = useUi();
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (expense) { setReason(expense.reason); setAmount(String(expense.amount / 100)); setErrors({}); setBusy(false); }
  }, [expense]);

  async function save(e) {
    e.preventDefault();
    const paise = parseRupeesToPaise(amount);
    const errs = {};
    if (!reason.trim()) errs.reason = 'Reason cannot be empty.';
    if (paise === null || paise <= 0) errs.amount = 'Enter an amount above 0.';
    setErrors(errs);
    if (Object.keys(errs).length || busy) return;
    setBusy(true);
    updateDoc(doc(db, 'users', user.uid, 'expenses', expense.id), { reason: reason.trim(), amount: paise })
      .catch(() => toast('Could not update that expense', 'Check your connection and try again.', 6000));
    toast('Expense updated');
    onClose();
  }

  return (
    <Sheet open={!!expense} onClose={onClose} title="Edit expense">
      <form onSubmit={save} className="flex flex-col gap-4" noValidate>
        <Field label="Reason" htmlFor="e-reason" error={errors.reason}>
          <input id="e-reason" maxLength={120} className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <Field label="Amount (₹)" htmlFor="e-amount" error={errors.amount}>
          <input id="e-amount" inputMode="decimal" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <button type="submit" className={btnPrimary} disabled={busy}>Save changes</button>
      </form>
    </Sheet>
  );
}
