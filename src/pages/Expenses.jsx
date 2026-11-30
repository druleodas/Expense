import { useMemo, useState } from 'react';
import { deleteDoc, doc } from 'firebase/firestore';
import { Download, Pencil, Search, Trash2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { addDays, currentMonthIST, formatDate, formatTime, istParts, monthRange, weekStart } from '../lib/dates';
import { downloadExpensesCsv } from '../lib/csv';
import { formatPaise } from '../lib/money';
import { sum } from '../lib/stats';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useUi } from '../context/UiContext';
import ConfirmDialog from '../components/ConfirmDialog';
import EditExpenseSheet from '../components/EditExpenseSheet';
import { EmptyState, btnGhost, inputCls } from '../components/ui';

const FILTERS = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This week'], ['month', 'This month'], ['custom', 'Custom']];

export default function Expenses() {
  const { user } = useAuth();
  const { expenses } = useData();
  const { toast, openAdd } = useUi();
  const [filter, setFilter] = useState('month');
  const [text, setText] = useState('');
  const today = istParts().date;
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const [start, end] = useMemo(() => {
    if (filter === 'today') return [today, today];
    if (filter === 'yesterday') return [addDays(today, -1), addDays(today, -1)];
    if (filter === 'week') return [weekStart(today), addDays(weekStart(today), 6)];
    if (filter === 'month') return monthRange(currentMonthIST());
    return [from, to];
  }, [filter, today, from, to]);

  const rangeInvalid = filter === 'custom' && (!from || !to || from > to);
  const q = text.trim().toLowerCase();
  const rows = rangeInvalid ? [] : expenses.filter((e) => e.date >= start && e.date <= end && (!q || e.reason.toLowerCase().includes(q)));

  const groups = [];
  for (const e of rows) {
    const g = groups[groups.length - 1];
    if (g && g.date === e.date) g.items.push(e); else groups.push({ date: e.date, items: [e] });
  }

  function remove() {
    const id = deleting.id;
    setDeleting(null);
    deleteDoc(doc(db, 'users', user.uid, 'expenses', id)).catch(() => toast('Could not delete that expense', 'Check your connection and try again.', 6000));
    toast('Expense deleted');
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-extrabold">Expenses</h1>

      <div className="relative">
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/50 dark:text-paper/50" />
        <input aria-label="Search by reason" className={`${inputCls} pl-11`} placeholder="Search by reason" value={text} onChange={(e) => setText(e.target.value)} />
      </div>

      <div role="tablist" aria-label="Date filter" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {FILTERS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}
            className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium ${filter === id ? 'border-ink bg-ink text-paper dark:border-paper dark:bg-paper dark:text-ink' : 'border-ink/15 dark:border-paper/20'}`}>
            {label}
          </button>
        ))}
      </div>

      {filter === 'custom' && (
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold">From<input type="date" className={`${inputCls} mt-1`} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="text-sm font-semibold">To<input type="date" className={`${inputCls} mt-1`} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
      )}
      {rangeInvalid && <p role="alert" className="text-sm text-spend dark:text-spend-bright">Choose a start date that is on or before the end date.</p>}

      <div className="flex items-center justify-between">
        <p className="text-sm text-ink/65 dark:text-paper/65">{rows.length} {rows.length === 1 ? 'expense' : 'expenses'}, <span className="font-semibold text-spend dark:text-spend-bright">{formatPaise(sum(rows))}</span></p>
        <button type="button" disabled={!rows.length} onClick={() => downloadExpensesCsv(rows)} className={`${btnGhost} min-h-10 text-sm disabled:opacity-40`}><Download size={16} /> CSV</button>
      </div>

      {rows.length === 0 && !rangeInvalid ? (
        expenses.length === 0 ? (
          <EmptyState title="No expenses yet"><button type="button" onClick={openAdd} className="font-semibold underline underline-offset-4">Add your first expense</button></EmptyState>
        ) : (
          <EmptyState title="Nothing matches">Try another date range or search.</EmptyState>
        )
      ) : (
        groups.map((g) => (
          <section key={g.date} aria-label={formatDate(g.date)}>
            <h2 className="mb-1 text-sm font-semibold text-ink/60 dark:text-paper/60">{formatDate(g.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</h2>
            <ul className="divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-paper-card dark:divide-paper/10 dark:border-paper/10 dark:bg-ink-soft">
              {g.items.map((e) => (
                <li key={e.id} className="flex items-center gap-2 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{e.reason}</p>
                    <p className="text-sm text-ink/55 dark:text-paper/55">{formatTime(e.timestamp)}{e.category ? `, ${e.category}` : ''}</p>
                  </div>
                  <span className="font-display font-extrabold text-spend dark:text-spend-bright">{formatPaise(e.amount)}</span>
                  <button type="button" aria-label={`Edit ${e.reason}`} onClick={() => setEditing(e)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5 dark:hover:bg-paper/10"><Pencil size={17} /></button>
                  <button type="button" aria-label={`Delete ${e.reason}`} onClick={() => setDeleting(e)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5 dark:hover:bg-paper/10"><Trash2 size={17} /></button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      <EditExpenseSheet expense={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog open={!!deleting} title="Delete this expense?" body={deleting ? `${deleting.reason}, ${formatPaise(deleting.amount)}. Your totals and reports will update.` : ''} onConfirm={remove} onClose={() => setDeleting(null)} />
    </div>
  );
}
