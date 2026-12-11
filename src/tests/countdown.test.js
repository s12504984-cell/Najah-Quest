import { describe, expect, it } from 'vitest';
import { countdownSnapshot } from '../hooks/useCountdown.js';

describe('countdown snapshot', () => {
  const target = '2026-12-15T12:00:00Z';
  const deadline = Date.parse(target);

  it('rounds up fractions and splits remaining seconds into time units', () => {
    expect(countdownSnapshot(target, deadline - 90_123_250)).toEqual({
      remainingSeconds: 90_124,
      days: 1,
      hours: 1,
      minutes: 2,
      seconds: 4,
      status: 'running',
    });
    expect(countdownSnapshot(target, deadline - 1).remainingSeconds).toBe(1);
  });

  it('clamps elapsed deadlines to exactly zero', () => {
    const elapsed = {
      remainingSeconds: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      status: 'elapsed',
    };
    expect(countdownSnapshot(target, deadline)).toEqual(elapsed);
    expect(countdownSnapshot(target, deadline + 12_000)).toEqual(elapsed);
  });

  it('distinguishes disabled or missing targets from corrupt time data', () => {
    expect(countdownSnapshot(target, deadline, false).status).toBe('pending');
    expect(countdownSnapshot(null, deadline).status).toBe('pending');
    expect(countdownSnapshot('2026-02-30T12:00:00Z', deadline).status).toBe(
      'invalid',
    );
    expect(countdownSnapshot('2026-12-15', deadline).status).toBe('invalid');
  });
});
