import { describe, expect, it } from 'vitest';
import { formatPrice, formatTime12, slotStartDate } from './format';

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

describe('slotStartDate', () => {
  it('builds a UTC instant from a date and start time', () => {
    expect(slotStartDate('2026-12-19', '08:00').toISOString()).toBe(
      '2026-12-19T08:00:00.000Z',
    );
  });
});
