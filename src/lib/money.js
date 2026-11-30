// Money is stored as integer paise (₹1 = 100 paise) to avoid floating-point errors.
// Accepts "25000", "25,000", "₹25000.50". Returns paise, or null if invalid.
export function parseRupeesToPaise(input) {
  const s = String(input ?? '').replace(/[,\s₹]/g, '');
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  return parseInt(m[1], 10) * 100 + (m[2] ? parseInt(m[2].padEnd(2, '0'), 10) : 0);
}

export function formatPaise(paise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 ? 2 : 0,
  }).format(paise / 100);
}
