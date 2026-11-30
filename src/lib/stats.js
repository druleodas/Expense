import { addMonths } from './dates.js';

export const sum = (list) => list.reduce((a, e) => a + e.amount, 0);
export const inRange = (list, start, end) => list.filter((e) => e.date >= start && e.date <= end);

// Salary carries forward: a month uses the latest saved record at or before it.
// Saved records are never changed, so earlier months keep their original salary.
export function monthIncome(monthId, salaries, incentives) {
  let rec = null;
  for (const s of salaries) if (s.id <= monthId && (!rec || s.id > rec.id)) rec = s;
  const inc = incentives.filter((i) => i.applicableMonth === monthId).reduce((a, i) => a + i.amount, 0);
  const base = rec ? rec.baseSalary : 0;
  return { base, incentives: inc, total: base + inc, hasSalary: !!rec, incentiveEnabled: !!rec?.incentiveEnabled };
}

// Remaining / income x 100, only when income > 0.
export const savingsPct = (income, spent) => (income > 0 ? Math.round(((income - spent) / income) * 1000) / 10 : null);

export function totalsByKey(list, keyFn) {
  const m = new Map();
  for (const e of list) { const k = keyFn(e); if (k) m.set(k, (m.get(k) || 0) + e.amount); }
  return m;
}
export function topEntry(map, pick = 'max') {
  let best = null;
  for (const [k, v] of map) if (!best || (pick === 'max' ? v > best[1] : v < best[1])) best = [k, v];
  return best;
}
export function frequentReasons(list, n = 3) {
  const m = new Map();
  for (const e of list) { const k = e.reason.trim().toLowerCase(); const x = m.get(k) || { reason: e.reason.trim(), count: 0 }; x.count++; m.set(k, x); }
  return [...m.values()].sort((a, b) => b.count - a.count).slice(0, n).filter((x) => x.count > 1);
}

// One row per month from the first saved salary (or first expense) up to `last`.
export function incomeHistory(salaries, incentives, last) {
  const firsts = [...salaries.map((s) => s.id), ...incentives.map((i) => i.applicableMonth)].sort();
  if (!firsts.length) return [];
  const rows = [];
  for (let m = firsts[0]; m <= last; m = addMonths(m, 1)) rows.push({ month: m, ...monthIncome(m, salaries, incentives) });
  return rows.reverse();
}
