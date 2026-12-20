import { describe, expect, it } from 'vitest';
import {
  formatPrice,
  formatTime12,
  formatTimeRange,
  isSlotPast,
  slotStartDate,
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

describe('formatTime12', () => {
  it('converts 24h times to a 12h label', () => {
    expect(formatTime12('06:00')).toBe('6 AM');
    expect(formatTime12('22:00')).toBe('10 PM');
    expect(formatTime12('13:30')).toBe('1:30 PM');
  });

  it('handles midnight and noon', () => {
    expect(formatTime12('00:00')).toBe('12 AM');
    expect(formatTime12('12:00')).toBe('12 PM');
  });
});

describe('formatTimeRange', () => {
  it('shares the period when start and end match', () => {
    expect(formatTimeRange('08:00', '09:00')).toBe('8–9 AM');
    expect(formatTimeRange('17:00', '18:00')).toBe('5–6 PM');
    expect(formatTimeRange('12:00', '13:00')).toBe('12–1 PM');
  });

  it('shows both periods when they differ', () => {
    expect(formatTimeRange('11:00', '12:00')).toBe('11 AM–12 PM');
  });
});

describe('slotStartDate', () => {
  it('builds a UTC instant from a date and start time', () => {
    expect(slotStartDate('2026-12-19', '08:00').toISOString()).toBe(
      '2026-12-19T08:00:00.000Z',
    );
  });
});

describe('isSlotPast', () => {
  // 2026-12-20 12:00 IST == 06:30 UTC.
  const nowIstNoon = new Date('2026-12-20T06:30:00.000Z');

  it('treats an earlier slot today as past', () => {
    expect(isSlotPast('2026-12-20', '10:00', nowIstNoon)).toBe(true);
  });

  it('keeps a later slot today', () => {
    expect(isSlotPast('2026-12-20', '18:00', nowIstNoon)).toBe(false);
  });

  it('keeps all of a future day', () => {
    expect(isSlotPast('2026-12-21', '06:00', nowIstNoon)).toBe(false);
  });

  it('reads the slot time as IST, not UTC', () => {
    // 05:30 IST == 00:00 UTC. At 06:30 UTC (noon IST) this slot is past;
    // it would look future if the time were misread as UTC.
    expect(isSlotPast('2026-12-20', '05:30', nowIstNoon)).toBe(true);
  });
});
