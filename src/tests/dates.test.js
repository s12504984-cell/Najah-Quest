import { describe, expect, it } from 'vitest';
import {
  campusDate,
  campusDateTimeInput,
  getWeekStart,
  parseCampusDateTime,
  toCalendarFile,
} from '../utils/dates.js';

describe('campus dates', () => {
  it('uses the Asia/Hebron calendar day and starts the week on Sunday', () => {
    expect(campusDate('2026-12-12T22:30:00Z')).toBe('2026-12-13');
    expect(campusDateTimeInput('2026-12-12T22:30:00Z')).toBe(
      '2026-12-13T00:30',
    );
    expect(getWeekStart('2026-12-13')).toBe('2026-12-13');
    expect(getWeekStart('2026-12-12')).toBe('2026-12-06');
  });

  it('rejects malformed dates without crashing the caller', () => {
    expect(campusDate('not-a-date')).toBe('');
    expect(campusDateTimeInput(null)).toBe('');
    expect(getWeekStart('2026-02-30')).toBe('');
  });

  it('converts valid campus input and rejects impossible dates and clock gaps', () => {
    expect(parseCampusDateTime('2026-12-15T10:00')).toEqual({
      status: 'valid',
      iso: '2026-12-15T08:00:00.000Z',
      offsets: ['+02:00'],
    });
    expect(parseCampusDateTime('2025-02-30T10:00').status).toBe('invalid');
    expect(parseCampusDateTime('2025-04-12T02:30').status).toBe('invalid');
  });

  it('requires an offset for a repeated campus time', () => {
    expect(parseCampusDateTime('2025-10-25T01:30')).toEqual({
      status: 'ambiguous',
      iso: null,
      offsets: ['+03:00', '+02:00'],
    });
    expect(parseCampusDateTime('2025-10-25T01:30', '+03:00').iso).toBe(
      '2025-10-24T22:30:00.000Z',
    );
    expect(parseCampusDateTime('2025-10-25T01:30', '+02:00').iso).toBe(
      '2025-10-24T23:30:00.000Z',
    );
    expect(parseCampusDateTime('2025-10-25T01:30', '+05:00').status).toBe(
      'invalid',
    );
  });
});

it('exports UTF-8 events with stable UIDs, escaped fields and UTC timestamps', async () => {
  const title =
    'امتحان هياكل البيانات والخوارزميات في الفصل الدراسي الحالي، موعد تجريبي';
  const file = toCalendarFile([
    {
      id: 'exam-comp231-mid',
      title: { en: 'Midterm', ar: title },
      startsAt: '2026-12-15T09:00:00Z',
      durationMinutes: 90,
      room: 'قاعة ١, الطابق الثاني; قسم أ',
      notes: 'سطر أول\nسطر ثان',
    },
  ]);
  expect(file.type).toBe('text/calendar;charset=utf-8');
  const content = await file.text();
  expect(content).toContain('UID:exam-comp231-mid@najahquest.demo\r\n');
  expect(content).toContain(
    'DTSTART:20261215T090000Z\r\nDTEND:20261215T103000Z',
  );
  expect(content).toContain('DESCRIPTION:سطر أول\\nسطر ثان');
  const unfolded = content.replaceAll('\r\n ', '');
  expect(unfolded).toContain(`SUMMARY:${title}`);
  expect(unfolded).toContain('LOCATION:قاعة ١\\, الطابق الثاني\\; قسم أ');
  for (const line of content.split('\r\n')) {
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  }
});
