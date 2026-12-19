export function slotStartDate(dateIso: string, startTime: string): Date {
  const [y, m, d] = dateIso.slice(0, 10).split('-').map(Number);
  const [hh, mm] = startTime.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm));
}

export function formatDateLabel(date: string): string {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function formatPrice(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
