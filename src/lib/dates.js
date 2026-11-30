// All dates and reporting use Asia/Kolkata (IST). Dates are "YYYY-MM-DD", months are "YYYY-MM".
export const IST = 'Asia/Kolkata';
const pad = (n) => String(n).padStart(2, '0');

export function istParts(d = new Date()) {
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(d);
  const g = (t) => p.find((x) => x.type === t).value;
  return { year: +g('year'), month: +g('month'), date: `${g('year')}-${g('month')}-${g('day')}`, hhmm: `${g('hour')}:${g('minute')}`, hour: +g('hour') };
}

export const currentMonthIST = () => istParts().date.slice(0, 7);
export const isMonthId = (v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
export const monthIdOf = (date) => date.slice(0, 7);

const utc = (date) => { const [y, m, d] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const addDays = (date, n) => { const t = utc(date); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export const weekStart = (date) => addDays(date, -((utc(date).getUTCDay() + 6) % 7)); // Monday
export function addMonths(id, n) {
  const [y, m] = id.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}
export function daysInMonth(id) { const [y, m] = id.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
export const monthRange = (id) => [`${id}-01`, `${id}-${pad(daysInMonth(id))}`];

export function formatDate(date, opts = { day: 'numeric', month: 'short' }) {
  return utc(date).toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });
}
export const formatMonthId = (id) => formatDate(`${id}-01`, { month: 'long', year: 'numeric' });
export const monthShort = (id) => formatDate(`${id}-01`, { month: 'short' });
export const formatTime = (d) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: IST });
