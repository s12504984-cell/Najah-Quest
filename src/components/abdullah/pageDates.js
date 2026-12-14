import {
  campusDate,
  campusDateTimeInput,
  formatCampusTime,
  getWeekStart,
  parseCampusDateTime,
} from '../../utils/dates.js';

export const toLocalDate = campusDate;
export const toLocalTime = (instant) => campusDateTimeInput(instant).slice(11);
export const isValidDateString = (date) => Boolean(date && getWeekStart(date));

export function makeInstant(date, time) {
  if (!date || !time) return null;
  return parseCampusDateTime(date + 'T' + time).iso;
}

export function addDays(date, days) {
  const result = new Date(date + 'T00:00:00Z');
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}
// الأحد بداية الأسبوع
export const weekStart = getWeekStart;
export const weekDays = (dateStr) =>
  Array.from({ length: 5 }, (_, i) => addDays(weekStart(dateStr), i)); // الأحد–الخميس
export const dayOfWeek = (dateStr) =>
  new Date(dateStr + 'T00:00:00Z').getUTCDay();

const ar = (opts) =>
  new Intl.DateTimeFormat('ar-u-nu-latn', { timeZone: 'UTC', ...opts });
export const fmtDay = (dateStr) =>
  ar({ weekday: 'long' }).format(new Date(dateStr + 'T00:00:00Z'));
export const fmtShort = (dateStr) =>
  ar({ day: 'numeric', month: 'short' }).format(
    new Date(dateStr + 'T00:00:00Z'),
  );
export const fmtLong = (dateStr) =>
  ar({ weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(dateStr + 'T00:00:00Z'),
  );
export const fmtMonth = (year, month) =>
  ar({ month: 'long', year: 'numeric' }).format(
    new Date(Date.UTC(year, month, 1)),
  );
export const fmtDateTime = formatCampusTime;

export function splitCountdown(targetIso, nowMs = Date.now()) {
  const total = Math.max(0, Math.ceil((Date.parse(targetIso) - nowMs) / 1000));
  return {
    total,
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}
export const minutesBetween = (a, b) =>
  Math.round((Date.parse(b) - Date.parse(a)) / 60000);

// نفس حدود شبكة الجدول تُستخدم للتحقق من مواعيد النموذج.
export const SCHEDULE_START_HOUR = 8;
export const SCHEDULE_END_HOUR = 18;

export function isScheduleDay(date) {
  return isValidDateString(date) && dayOfWeek(date) < 5;
}

export function isScheduleTime(start, end) {
  const first = String(SCHEDULE_START_HOUR).padStart(2, '0') + ':00';
  const last = String(SCHEDULE_END_HOUR).padStart(2, '0') + ':00';
  return start >= first && end <= last && start < end;
}

export function canCheckIn(lecture, now = new Date()) {
  return (
    toLocalDate(lecture.startsAt) === toLocalDate(now) &&
    now.getTime() >= Date.parse(lecture.startsAt)
  );
}
