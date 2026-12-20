export function slotStartDate(dateIso: string, startTime: string): Date {
  const [y, m, d] = dateIso.slice(0, 10).split('-').map(Number);
  const [hh, mm] = startTime.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm));
}

// Slot HH:MM times are IST wall-clock; IST is a fixed UTC+5:30 with no DST.
const IST_OFFSET_MINUTES = 330;

/** Absolute instant a slot starts, reading its HH:MM as IST. */
export function slotStartInstant(dateIso: string, startTime: string): Date {
  const [y, m, d] = dateIso.slice(0, 10).split('-').map(Number);
  const [hh, mm] = startTime.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MINUTES * 60_000);
}

/** True once a slot's start time has passed (compared in real time, TZ-agnostic). */
export function isSlotPast(
  dateIso: string,
  startTime: string,
  now: Date = new Date(),
): boolean {
  return slotStartInstant(dateIso, startTime).getTime() <= now.getTime();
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

export function formatTime12(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const period = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0
    ? `${h12} ${period}`
    : `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/** "08:00","09:00" → "8–9 AM"; "11:00","12:00" → "11 AM–12 PM". */
export function formatTimeRange(start: string, end: string): string {
  const s = formatTime12(start);
  const e = formatTime12(end);
  const samePeriod = s.slice(-2) === e.slice(-2);
  return samePeriod ? `${s.slice(0, -3)}–${e}` : `${s}–${e}`;
}

export function formatPrice(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
