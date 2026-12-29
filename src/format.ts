import type { YearMonth } from './model';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Whole NZ dollars, e.g. `$412,000` or `-$1,500`. */
export function formatCurrency(amount: number): string {
  const rounded = Math.round(amount);
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${rounded < 0 ? '-' : ''}$${digits}`;
}

/** Short form for chart axes, e.g. `$1.5m` or `$500k`. */
export function formatCompact(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const size = Math.abs(amount);
  if (size >= 1_000_000) return `${sign}$${+(size / 1_000_000).toFixed(1)}m`;
  if (size >= 1_000) return `${sign}$${+(size / 1_000).toFixed(0)}k`;
  return `${sign}$${size.toFixed(0)}`;
}

export function formatMonth(month: YearMonth): string {
  const [year, number] = month.split('-');
  return `${MONTH_NAMES[Number(number) - 1]} ${year}`;
}

export function formatPercent(rate: number): string {
  return `${+(rate * 100).toFixed(2)}%`;
}

export function toYearMonth(date: Date): YearMonth {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
