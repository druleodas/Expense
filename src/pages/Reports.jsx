import { useState } from 'react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useData } from '../context/DataContext';
import { useUi } from '../context/UiContext';
import { addDays, addMonths, currentMonthIST, daysInMonth, formatDate, formatMonthId, formatTime, istParts, monthRange, monthShort, weekStart } from '../lib/dates';
import { formatPaise } from '../lib/money';
import { frequentReasons, inRange, savingsPct, sum, topEntry, totalsByKey } from '../lib/stats';
import { EmptyState, PeriodNav, StatCard } from '../components/ui';

const PALETTE = ['#E8573F', '#0A7F58', '#3B82F6', '#F59E0B', '#8B5CF6', '#14B8A6', '#EC4899', '#64748B', '#84CC16', '#F97316'];
const short = (p) => { const r = p / 100; return r >= 100000 ? `${+(r / 100000).toFixed(1)}L` : r >= 1000 ? `${+(r / 1000).toFixed(1)}k` : r; };

function BarsChart({ data, selected, onSelect }) {
  return (
    <div className="h-56 w-full text-ink/60 dark:text-paper/60">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'currentColor', fontSize: 12 }} interval="preserveStartEnd" />
          <YAxis tickFormatter={short} tickLine={false} axisLine={false} tick={{ fill: 'currentColor', fontSize: 12 }} width={44} />
          <Tooltip formatter={(v) => [formatPaise(v), 'Spent']} cursor={{ fill: 'rgba(128,128,128,.12)' }} contentStyle={{ borderRadius: 12 }} />
          <Bar dataKey="total" radius={[6, 6, 0, 0]} onClick={(d) => onSelect(d.key ?? d.payload?.key)}>
            {data.map((d) => <Cell key={d.key} cursor="pointer" fill="#E8573F" fillOpacity={selected && d.key !== selected ? 0.45 : 1} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ExpenseList({ title, items }) {
  return (
    <div className="rounded-2xl bg-ink/5 p-4 dark:bg-paper/10">
      <p className="mb-2 font-semibold">{title}</p>
      <ul className="flex flex-col gap-1 text-sm">
        {items.length === 0 ? <li>No expenses.</li> : items.map((e) => (
          <li key={e.id} className="flex justify-between gap-3"><span className="truncate">{e.reason} <span className="opacity-55">{formatTime(e.timestamp)}</span></span><span className="font-semibold">{formatPaise(e.amount)}</span></li>
        ))}
      </ul>
    </div>
  );
}

const Facts = ({ rows }) => (
  <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 rounded-2xl border border-ink/10 bg-paper-card p-4 text-sm dark:border-paper/10 dark:bg-ink-soft">
    {rows.filter(Boolean).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink/65 dark:text-paper/65">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
  </dl>
);

function Weekly() {
  const { expenses, incomeFor } = useData();
  const today = istParts().date;
  const [start, setStart] = useState(weekStart(today));
  const [sel, setSel] = useState(null);
  const end = addDays(start, 6);
  const exp = inRange(expenses, start, end);
  const byDay = totalsByKey(exp, (e) => e.date);
  const days = Array.from({ length: 7 }, (_, i) => { const d = addDays(start, i); return { key: d, label: formatDate(d, { weekday: 'short' }), total: byDay.get(d) || 0 }; });
  const elapsed = days.filter((d) => d.key <= today);
  const hi = topEntry(new Map(elapsed.filter((d) => d.total > 0).map((d) => [d.key, d.total])));
  const lo = topEntry(new Map(elapsed.map((d) => [d.key, d.total])), 'min');
  const freq = frequentReasons(exp);
  const refDate = end < today ? end : today;
  const refMonth = refDate.slice(0, 7);
  const inc = incomeFor(refMonth);
  const left = inc.hasSalary ? inc.total - sum(expenses.filter((e) => e.date.startsWith(refMonth))) : null;

  return (
    <div className="flex flex-col gap-4">
      <PeriodNav label={`${formatDate(start)} to ${formatDate(end)}`} onPrev={() => { setStart(addDays(start, -7)); setSel(null); }} onNext={() => { setStart(addDays(start, 7)); setSel(null); }} nextDisabled={end >= today} />
      <StatCard label="Spent this week" value={formatPaise(sum(exp))} tone="spend" />
      {exp.length === 0 ? <EmptyState title="No spending this week">Tap + to add an expense and your daily chart will appear here.</EmptyState> : (
        <>
          <BarsChart data={days} selected={sel} onSelect={setSel} />
          <p className="text-sm text-ink/60 dark:text-paper/60">Tap a bar to see that day's expenses.</p>
          {sel && <ExpenseList title={formatDate(sel, { weekday: 'long', day: 'numeric', month: 'short' })} items={exp.filter((e) => e.date === sel)} />}
          <Facts rows={[
            hi && ['Highest spending day', `${formatDate(hi[0], { weekday: 'short' })}, ${formatPaise(hi[1])}`],
            lo && ['Lowest spending day', `${formatDate(lo[0], { weekday: 'short' })}, ${formatPaise(lo[1])}`],
            freq.length > 0 && ['Most frequent', freq.map((f) => `${f.reason} (${f.count})`).join(', ')],
            ['Left from this month\u2019s income', left === null ? 'Set your salary in Profile' : formatPaise(left)],
          ]} />
        </>
      )}
    </div>
  );
}

function Monthly() {
  const { expenses, incomeFor } = useData();
  const { month, setMonth } = useUi();
  const [sel, setSel] = useState(null);
  const [selCat, setSelCat] = useState(null);
  const inc = incomeFor(month);
  const [s, e] = monthRange(month);
  const exp = inRange(expenses, s, e);
  const spent = sum(exp);
  const prev = inRange(expenses, ...monthRange(addMonths(month, -1)));
  const byDay = totalsByKey(exp, (x) => x.date);
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => { const d = `${month}-${String(i + 1).padStart(2, '0')}`; return { key: d, label: String(i + 1), total: byDay.get(d) || 0 }; });
  const cats = totalsByKey(exp, (x) => x.category);
  const catData = [...cats].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const hiCat = topEntry(cats);
  const hiDay = topEntry(byDay);
  const pct = savingsPct(inc.total, spent);
  const diff = spent - sum(prev);
  const go = (n) => { setMonth(addMonths(month, n)); setSel(null); setSelCat(null); };

  return (
    <div className="flex flex-col gap-4">
      <PeriodNav label={formatMonthId(month)} onPrev={() => go(-1)} onNext={() => go(1)} nextDisabled={month >= currentMonthIST()} />
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Income" value={formatPaise(inc.total)} />
        <StatCard label="Incentives" value={formatPaise(inc.incentives)} />
        <StatCard label="Expenses" value={formatPaise(spent)} tone="spend" />
        <StatCard label="Remaining" value={formatPaise(inc.total - spent)} tone={inc.total - spent < 0 ? 'spend' : 'gain'} />
      </div>
      {!inc.hasSalary && <p className="text-sm text-ink/65 dark:text-paper/65">No salary is saved for this month, so income shows as ₹0.</p>}
      {exp.length === 0 ? <EmptyState title="No spending this month">Add expenses and your charts will appear here.</EmptyState> : (
        <>
          <h2 className="font-display text-lg font-extrabold">Daily spending</h2>
          <BarsChart data={days} selected={sel} onSelect={setSel} />
          {sel && <ExpenseList title={formatDate(sel, { weekday: 'long', day: 'numeric', month: 'short' })} items={exp.filter((x) => x.date === sel)} />}
          {catData.length > 0 && (
            <>
              <h2 className="font-display text-lg font-extrabold">By category</h2>
              <div className="h-52 w-full">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={catData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={84} onClick={(d) => setSelCat(d.name)}>
                      {catData.map((c, i) => <Cell key={c.name} cursor="pointer" fill={PALETTE[i % PALETTE.length]} fillOpacity={selCat && c.name !== selCat ? 0.4 : 1} stroke="none" />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [formatPaise(v), n]} contentStyle={{ borderRadius: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{catData.map((c, i) => <li key={c.name} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />{c.name} {formatPaise(c.value)}</li>)}</ul>
              {selCat && <ExpenseList title={selCat} items={exp.filter((x) => x.category === selCat)} />}
              {exp.some((x) => !x.category) && <p className="text-sm text-ink/60 dark:text-paper/60">{exp.filter((x) => !x.category).length} expenses have no category and are not in this chart.</p>}
            </>
          )}
          <Facts rows={[
            hiCat && ['Highest spending category', `${hiCat[0]}, ${formatPaise(hiCat[1])}`],
            hiDay && ['Highest spending day', `${formatDate(hiDay[0])}, ${formatPaise(hiDay[1])}`],
            pct !== null && ['Savings', `${pct}%`],
            prev.length > 0 ? ['Compared with last month', diff === 0 ? 'Same' : `${formatPaise(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'}`] : ['Compared with last month', 'No spending recorded then'],
          ]} />
        </>
      )}
    </div>
  );
}

function Annual() {
  const { expenses, incomeFor } = useData();
  const now = istParts();
  const [year, setYear] = useState(now.year);
  const [sel, setSel] = useState(null);
  const lastMonth = year === now.year ? now.month : 12;
  const rows = Array.from({ length: lastMonth }, (_, i) => {
    const id = `${year}-${String(i + 1).padStart(2, '0')}`;
    const inc = incomeFor(id);
    const exp = expenses.filter((e) => e.date.startsWith(id));
    return { key: id, label: monthShort(id), total: sum(exp), income: inc.total, incentives: inc.incentives, hasSalary: inc.hasSalary, count: exp.length };
  });
  const yearExp = rows.reduce((a, r) => a + r.total, 0);
  const counted = rows.filter((r) => r.hasSalary);
  const income = counted.reduce((a, r) => a + r.income, 0);
  const withSpend = rows.filter((r) => r.count > 0);
  const hi = withSpend.length ? withSpend.reduce((a, r) => (r.total > a.total ? r : a)) : null;
  const lo = withSpend.length > 1 ? withSpend.reduce((a, r) => (r.total < a.total ? r : a)) : null;
  const s = rows.find((r) => r.key === sel);
  const go = (n) => { setYear(year + n); setSel(null); };

  return (
    <div className="flex flex-col gap-4">
      <PeriodNav label={String(year)} onPrev={() => go(-1)} onNext={() => go(1)} nextDisabled={year >= now.year} />
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Income" value={formatPaise(income)} />
        <StatCard label="Incentives" value={formatPaise(counted.reduce((a, r) => a + r.incentives, 0))} />
        <StatCard label="Expenses" value={formatPaise(yearExp)} tone="spend" />
        <StatCard label="Total savings" value={formatPaise(income - sum(counted.map((r) => ({ amount: r.total }))))} tone="gain" />
      </div>
      {counted.length < rows.length && <p className="text-sm text-ink/65 dark:text-paper/65">Income and savings count only months with a saved salary ({counted.length} of {rows.length}).</p>}
      {withSpend.length === 0 ? <EmptyState title={`No spending in ${year}`}>Your month-by-month chart appears after you add expenses.</EmptyState> : (
        <>
          <BarsChart data={rows} selected={sel} onSelect={setSel} />
          <p className="text-sm text-ink/60 dark:text-paper/60">Tap a month to compare income and spending.</p>
          {s && <Facts rows={[['Month', formatMonthId(s.key)], ['Income', formatPaise(s.income)], ['Expenses', formatPaise(s.total)], s.hasSalary && ['Saved', formatPaise(s.income - s.total)]]} />}
          <Facts rows={[hi && ['Highest spending month', `${formatMonthId(hi.key)}, ${formatPaise(hi.total)}`], lo && ['Lowest spending month', `${formatMonthId(lo.key)}, ${formatPaise(lo.total)}`]]} />
        </>
      )}
    </div>
  );
}

export default function Reports() {
  const [tab, setTab] = useState('monthly');
  const TABS = [['weekly', 'Weekly'], ['monthly', 'Monthly'], ['annual', 'Annual']];
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-extrabold">Reports</h1>
      <div role="tablist" aria-label="Report period" className="grid grid-cols-3 rounded-2xl bg-ink/5 p-1 dark:bg-paper/10">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-11 rounded-xl text-sm font-semibold ${tab === id ? 'bg-paper-card shadow dark:bg-ink' : ''}`}>{label}</button>
        ))}
      </div>
      {tab === 'weekly' && <Weekly />}
      {tab === 'monthly' && <Monthly />}
      {tab === 'annual' && <Annual />}
    </div>
  );
}
