// Slot instants are rendered in IST; IST is a fixed UTC+5:30 with no DST.
const IST_OFFSET_MINUTES = 330;
const IST_TZ = 'Asia/Kolkata';

/** Absolute instant for a calendar day (YYYY-MM-DD) + "HH:mm" read as IST. */
export function slotStartInstant(dateIso: string, hhmm: string): Date {
  const [y, m, d] = dateIso.slice(0, 10).split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MINUTES * 60_000);
}

/** True once an instant (ISO string) has passed. */
export function isPast(iso: string, now: Date = new Date()): boolean {
  return new Date(iso).getTime() <= now.getTime();
}

/** True once a date (YYYY-MM-DD) + "HH:mm" read as IST has passed — for admin input. */
export function isAdminSlotPast(
  dateIso: string,
  hhmm: string,
  now: Date = new Date(),
): boolean {
  return slotStartInstant(dateIso, hhmm).getTime() <= now.getTime();
}

/** Day label for a YYYY-MM-DD string (date chips), e.g. "Sat, 20 Dec". */
export function formatDateLabel(date: string): string {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

/** Day label for an ISO instant, rendered in IST. */
export function formatDateLabelIso(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: IST_TZ,
  });
}

/** Format a @db.Time value (a 1970-dated ISO instant) as a clock label like "6 AM". */
export function formatClockTime(iso: string): string {
  const d = new Date(iso);
  return hm12(d.getUTCHours(), d.getUTCMinutes());
}

/** A @db.Time ISO instant → "HH:mm" for a <input type="time">. */
export function toClockInput(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(
    d.getUTCMinutes(),
  ).padStart(2, '0')}`;
}

function hm12(h: number, m: number): string {
  const period = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0
    ? `${h12} ${period}`
    : `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/** The IST hour/minute of an ISO instant. */
function istHourMinute(iso: string): { h: number; m: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(iso));
  const h = Number(parts.find((p) => p.type === 'hour')?.value);
  const m = Number(parts.find((p) => p.type === 'minute')?.value);
  // Intl may render midnight as "24" in some engines; normalise to 0.
  return { h: h % 24, m };
}

/** Two ISO instants → an IST range, e.g. "8–9 AM"; "11 AM–12 PM". */
export function formatTimeRange(startIso: string, endIso: string): string {
  const a = istHourMinute(startIso);
  const b = istHourMinute(endIso);
  const s = hm12(a.h, a.m);
  const e = hm12(b.h, b.m);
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
