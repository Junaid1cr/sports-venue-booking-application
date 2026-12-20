import { describe, expect, it } from 'vitest';
import {
  formatClockTime,
  formatPrice,
  formatTimeRange,
  isAdminSlotPast,
  isPast,
  slotStartInstant,
} from './format';

describe('formatPrice', () => {
  it('formats INR with the ₹ symbol and no decimals', () => {
    expect(formatPrice(800)).toContain('₹');
    expect(formatPrice(800)).toContain('800');
    expect(formatPrice(800)).not.toContain('.');
  });

  it('groups thousands in the Indian style', () => {
    expect(formatPrice(1150)).toContain('1,150');
  });
});

describe('formatClockTime', () => {
  it('formats a @db.Time ISO (1970 instant) as a 12h label', () => {
    expect(formatClockTime('1970-01-01T06:00:00.000Z')).toBe('6 AM');
    expect(formatClockTime('1970-01-01T22:00:00.000Z')).toBe('10 PM');
    expect(formatClockTime('1970-01-01T13:30:00.000Z')).toBe('1:30 PM');
  });

  it('handles midnight and noon', () => {
    expect(formatClockTime('1970-01-01T00:00:00.000Z')).toBe('12 AM');
    expect(formatClockTime('1970-01-01T12:00:00.000Z')).toBe('12 PM');
  });
});

describe('formatTimeRange', () => {
  // ISO instants, rendered in IST. 02:30 UTC == 08:00 IST, etc.
  it('shares the period when start and end match', () => {
    expect(
      formatTimeRange('2026-12-20T02:30:00.000Z', '2026-12-20T03:30:00.000Z'),
    ).toBe('8–9 AM');
    expect(
      formatTimeRange('2026-12-20T11:30:00.000Z', '2026-12-20T12:30:00.000Z'),
    ).toBe('5–6 PM');
    expect(
      formatTimeRange('2026-12-20T06:30:00.000Z', '2026-12-20T07:30:00.000Z'),
    ).toBe('12–1 PM');
  });

  it('shows both periods when they differ', () => {
    expect(
      formatTimeRange('2026-12-20T05:30:00.000Z', '2026-12-20T06:30:00.000Z'),
    ).toBe('11 AM–12 PM');
  });
});

describe('slotStartInstant', () => {
  it('reads a date + "HH:mm" as IST and returns the UTC instant', () => {
    // 08:00 IST == 02:30 UTC.
    expect(slotStartInstant('2026-12-19', '08:00').toISOString()).toBe(
      '2026-12-19T02:30:00.000Z',
    );
  });
});

describe('isPast', () => {
  const nowIstNoon = new Date('2026-12-20T06:30:00.000Z'); // noon IST

  it('treats an earlier instant as past', () => {
    // 04:30 UTC == 10:00 IST.
    expect(isPast('2026-12-20T04:30:00.000Z', nowIstNoon)).toBe(true);
  });

  it('keeps a later instant', () => {
    // 12:30 UTC == 18:00 IST.
    expect(isPast('2026-12-20T12:30:00.000Z', nowIstNoon)).toBe(false);
  });
});

describe('isAdminSlotPast', () => {
  const nowIstNoon = new Date('2026-12-20T06:30:00.000Z'); // noon IST

  it('treats an earlier slot today as past', () => {
    expect(isAdminSlotPast('2026-12-20', '10:00', nowIstNoon)).toBe(true);
  });

  it('keeps a later slot today', () => {
    expect(isAdminSlotPast('2026-12-20', '18:00', nowIstNoon)).toBe(false);
  });

  it('reads the slot time as IST, not UTC', () => {
    // 05:30 IST == 00:00 UTC, already past at noon IST.
    expect(isAdminSlotPast('2026-12-20', '05:30', nowIstNoon)).toBe(true);
  });
});
