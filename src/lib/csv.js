import { formatTime } from './dates.js';

// Cells starting with = + - @ are prefixed so spreadsheets never run them as formulas.
const cell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export function downloadExpensesCsv(expenses, filename = 'dr-leo-expenses.csv') {
  const rows = [['Date', 'Time', 'Reason', 'Category', 'Amount (INR)']];
  for (const e of expenses) rows.push([e.date, formatTime(e.timestamp), e.reason, e.category || '', (e.amount / 100).toFixed(2)]);
  const blob = new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
