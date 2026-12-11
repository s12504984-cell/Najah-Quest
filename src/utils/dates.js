import { CAMPUS_TIME_ZONE } from '../constants/domain.js';

const dayMilliseconds = 24 * 60 * 60 * 1000;
const campusFields = new Intl.DateTimeFormat('en-GB', {
  timeZone: CAMPUS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const campusOffset = new Intl.DateTimeFormat('en-GB', {
  timeZone: CAMPUS_TIME_ZONE,
  timeZoneName: 'longOffset',
});

export function campusDateTimeInput(instant) {
  const date = new Date(instant);
  if (instant == null || !Number.isFinite(date.getTime())) return '';
  const parts = campusFields.formatToParts(date);
  const { year, month, day, hour, minute } = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${year.padStart(4, '0')}-${month}-${day}T${hour}:${minute}`;
}

export function campusDate(instant = new Date()) {
  return campusDateTimeInput(instant).slice(0, 10);
}

export function getWeekStart(date) {
  const day = new Date(`${date}T00:00:00Z`);
  if (day.toJSON()?.slice(0, 10) !== date) return '';
  day.setUTCDate(day.getUTCDate() - day.getUTCDay());
  return day.toISOString().slice(0, 10);
}

export function formatCampusTime(instant, locale = 'ar-PS') {
  const date = new Date(instant);
  if (instant == null || !Number.isFinite(date.getTime()))
    return 'موعد غير متاح';
  return new Intl.DateTimeFormat(locale, {
    timeZone: CAMPUS_TIME_ZONE,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getCampusOffset(instant) {
  const zone = campusOffset
    .formatToParts(instant)
    .find(({ type }) => type === 'timeZoneName');
  return zone.value.slice(3) || '+00:00';
}

function offsetMilliseconds(offset) {
  const [hours, minutes, seconds = 0] = offset.slice(1).split(':').map(Number);
  const sign = offset.startsWith('-') ? -1 : 1;
  return sign * (hours * 3600 + minutes * 60 + seconds) * 1000;
}

export function parseCampusDateTime(value, offset) {
  const invalid = { status: 'invalid', iso: null, offsets: [] };
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return invalid;

  const wallTime = new Date(`${value}:00.000Z`);
  if (
    !Number.isFinite(wallTime.getTime()) ||
    wallTime.toISOString().slice(0, 16) !== value
  ) {
    return invalid;
  }

  // نجرّب الإزاحات حول الموعد ونطابق التاريخ المحلي لاكتشاف فجوة التوقيت أو ساعته المكررة.
  const wallMilliseconds = wallTime.getTime();
  const offsets = new Set(
    [-1, 0, 1].map((day) =>
      getCampusOffset(wallMilliseconds + day * dayMilliseconds),
    ),
  );
  const matches = [...offsets]
    .map((candidateOffset) => ({
      offset: candidateOffset,
      instant: new Date(wallMilliseconds - offsetMilliseconds(candidateOffset)),
    }))
    .filter(({ instant }) => campusDateTimeInput(instant) === value)
    .sort((a, b) => a.instant - b.instant);

  if (!matches.length) return invalid;

  const availableOffsets = matches.map((match) => match.offset);
  if (matches.length > 1 && !offset) {
    return { status: 'ambiguous', iso: null, offsets: availableOffsets };
  }

  const selected = offset
    ? matches.find((match) => match.offset === offset)
    : matches[0];
  if (!selected) return invalid;
  return {
    status: 'valid',
    iso: selected.instant.toISOString(),
    offsets: availableOffsets,
  };
}

function calendarTimestamp(instant) {
  return instant.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
}

function calendarText(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/[,;]/g, '\\$&');
}

function foldCalendarLine(line) {
  const encoder = new TextEncoder();
  let folded = '';
  let bytes = 0;
  for (const character of line) {
    const length = encoder.encode(character).length;
    if (bytes + length > 75) {
      folded += '\r\n ';
      bytes = 1;
    }
    folded += character;
    bytes += length;
  }
  return folded;
}

export function toCalendarFile(events, locale = 'ar-PS') {
  const language = locale.split('-')[0];
  const stamp = calendarTimestamp(new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Najah Quest//Calendar//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const event of events) {
    const start = new Date(event.startsAt);
    const end = new Date(
      event.endsAt ?? start.getTime() + event.durationMinutes * 60_000,
    );
    if (!/^[a-z0-9][a-z0-9_-]{0,190}$/.test(event.id) || !(end > start))
      continue;

    const title =
      event.translation?.[language] ?? event.title?.[language] ?? event.title;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.id}@najahquest.demo`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${calendarTimestamp(start)}`,
      `DTEND:${calendarTimestamp(end)}`,
      `SUMMARY:${calendarText(title)}`,
    );
    if (event.room) lines.push(`LOCATION:${calendarText(event.room)}`);
    if (event.notes) lines.push(`DESCRIPTION:${calendarText(event.notes)}`);
    if (event.status === 'cancelled') lines.push('STATUS:CANCELLED');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR', '');
  return new Blob([lines.map(foldCalendarLine).join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
}
