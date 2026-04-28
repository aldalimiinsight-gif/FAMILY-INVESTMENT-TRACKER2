export const CURRENCY_SYMBOLS = {
  USD: '$',
  QAR: 'QR ',
  SAR: 'SR ',
  AED: 'AED ',
  EUR: '€',
  GBP: '£',
};

export function fmtMoney(value, currency = 'USD', opts = {}) {
  if (value == null || isNaN(value)) return '—';
  const { compact = false, digits = 2 } = opts;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      notation: compact ? 'compact' : 'standard',
      maximumFractionDigits: digits,
      minimumFractionDigits: compact ? 0 : digits,
    }).format(value);
  } catch {
    return `${CURRENCY_SYMBOLS[currency] || ''}${Number(value).toLocaleString(
      'en-US',
      { maximumFractionDigits: digits }
    )}`;
  }
}

export function fmtNumber(value, digits = 2) {
  if (value == null || isNaN(value)) return '—';
  return Number(value).toLocaleString('en-US', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

export function fmtPct(value, digits = 1) {
  if (value == null || isNaN(value)) return '—';
  return `${Number(value).toFixed(digits)}%`;
}

export function fmtSignedPct(value, digits = 1) {
  if (value == null || isNaN(value)) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${Number(value).toFixed(digits)}%`;
}

export function fmtSignedMoney(value, currency = 'USD') {
  if (value == null || isNaN(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${fmtMoney(Math.abs(value), currency)}`;
}

export function fmtDate(d) {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    });
  } catch {
    return d;
  }
}

export function fmtMonth(period) {
  if (!period) return '—';
  const [y, m] = period.split('-');
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${months[Number(m) - 1] || m} ${y}`;
}

export function classNames(...xs) {
  return xs.filter(Boolean).join(' ');
}
