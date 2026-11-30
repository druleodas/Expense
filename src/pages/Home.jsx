import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useUi } from '../context/UiContext';
import { addMonths, currentMonthIST, formatDate, formatMonthId, formatTime, istParts } from '../lib/dates';
import { formatPaise } from '../lib/money';
import { savingsPct, sum, topEntry, totalsByKey } from '../lib/stats';
import { EmptyState, PeriodNav, StatCard, btnGhost } from '../components/ui';

function greeting() {
  const h = istParts().hour;
  return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
}

export default function Home() {
  const { profile } = useAuth();
  const { expenses, incomeFor } = useData();
  const { month, setMonth, openAdd, openIncentive } = useUi();

  const income = incomeFor(month);
  const monthExp = expenses.filter((e) => e.date.startsWith(month));
  const spent = sum(monthExp);
  const remaining = income.total - spent;
  const pct = savingsPct(income.total, spent);

  const prevExp = expenses.filter((e) => e.date.startsWith(addMonths(month, -1)));
  const topCat = topEntry(totalsByKey(monthExp, (e) => e.category));
  const topDay = topEntry(totalsByKey(monthExp, (e) => e.date));
  const insights = [];
  if (monthExp.length && prevExp.length) {
    const diff = spent - sum(prevExp);
    insights.push(diff === 0 ? 'You spent exactly what you spent last month.' : `You have spent ${formatPaise(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than all of ${formatMonthId(addMonths(month, -1))}.`);
  }
  if (topCat) insights.push(`Most of your money went to ${topCat[0]}: ${formatPaise(topCat[1])}.`);
  if (topDay) insights.push(`Your highest spending day was ${formatDate(topDay[0])}: ${formatPaise(topDay[1])}.`);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold">{greeting()}, {profile?.nickname || 'friend'}!</h1>
        <p className="mt-1 text-ink/70 dark:text-paper/70">Let's understand where your money is going.</p>
      </div>

      <button type="button" onClick={openAdd} className="flex min-h-16 items-center justify-center gap-3 rounded-3xl bg-spend font-display text-xl font-extrabold text-white shadow-lg active:scale-[.99]">
        <Plus size={26} /> ADD SPEND NOW
      </button>

      <PeriodNav label={formatMonthId(month)} onPrev={() => setMonth(addMonths(month, -1))} onNext={() => setMonth(addMonths(month, 1))} nextDisabled={month >= currentMonthIST()} />

      {!income.hasSalary && (
        <p className="rounded-2xl bg-ink/5 p-4 text-sm dark:bg-paper/10">
          No salary is saved for {formatMonthId(month)} yet. <Link to="/app/profile" className="font-semibold underline underline-offset-4">Set your salary</Link> to see your balance.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Monthly base salary" value={formatPaise(income.base)} />
        <StatCard label="Incentives received" value={formatPaise(income.incentives)} />
        <StatCard label="Total monthly income" value={formatPaise(income.total)} />
        <StatCard label="Total expenses" value={formatPaise(spent)} tone="spend" />
        <StatCard label="Remaining balance" value={formatPaise(remaining)} tone={remaining < 0 ? 'spend' : 'gain'} />
        <StatCard label="Savings" value={pct === null ? 'Not available' : `${pct}%`} tone={pct !== null && pct >= 0 ? 'gain' : undefined} />
      </div>

      {income.incentiveEnabled && (
        <button type="button" onClick={() => openIncentive(month)} className={btnGhost}>Add incentive for {formatMonthId(month)}</button>
      )}

      {insights.length > 0 && (
        <section aria-label="Insights" className="flex flex-col gap-2 rounded-3xl bg-ink/5 p-4 dark:bg-paper/10">
          {insights.map((t) => <p key={t} className="text-sm">{t}</p>)}
        </section>
      )}

      <section aria-label="Recent expenses">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="font-display text-xl font-extrabold">Recent spends</h2>
          <Link to="/app/expenses" className="text-sm underline underline-offset-4">See all</Link>
        </div>
        {monthExp.length === 0 ? (
          <EmptyState title="Nothing recorded yet">Tap ADD SPEND NOW and enter your first expense. It takes a few seconds.</EmptyState>
        ) : (
          <div className="ledger overflow-hidden rounded-2xl border border-ink/10 bg-paper-card dark:border-paper/10 dark:bg-ink-soft">
            {monthExp.slice(0, 5).map((e) => (
              <div key={e.id} className="flex h-12 items-center justify-between px-4">
                <span className="truncate font-medium">{e.reason}<span className="ml-2 text-sm font-normal text-ink/50 dark:text-paper/50">{formatDate(e.date)}, {formatTime(e.timestamp)}</span></span>
                <span className="ml-3 shrink-0 font-display font-extrabold text-spend dark:text-spend-bright">{formatPaise(e.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
