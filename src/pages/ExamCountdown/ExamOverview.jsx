import { Icon } from '../../components/shared/Icon.jsx';
import { Action } from '../../components/shared/PageControls.jsx';
import { countdownSnapshot } from '../../hooks/useCountdown.js';
import { formatCampusTime } from '../../utils/dates.js';
import { examEnd, examKinds, examTitle, readiness } from './examDetails.js';

const units = {
  days: 'أيام',
  hours: 'ساعات',
  minutes: 'دقائق',
  seconds: 'ثوانٍ',
};
const statusLabels = {
  running: 'امتحان قادم',
  started: 'بدأ الامتحان',
  past: 'انتهى الامتحان',
  cancelled: 'امتحان ملغى',
  invalid: 'الموعد غير صالح',
  pending: 'بانتظار الموعد',
};

// انتهاء العد يعني أن الامتحان بدأ، ونستخدم مدته لمعرفة متى ينتهي.
export function ExamHero({ exam, course, now, onWarRoom, onEdit, onDelete }) {
  const cancelled = exam.status === 'cancelled';
  const clock = countdownSnapshot(exam.startsAt, now, !cancelled);
  let status = clock.status;
  if (cancelled) status = 'cancelled';
  else if (status === 'elapsed')
    status = now >= examEnd(exam) ? 'past' : 'started';
  const percent = readiness(exam);
  const info = [
    [
      'event',
      <time dateTime={exam.startsAt}>{formatCampusTime(exam.startsAt)}</time>,
    ],
    ['schedule', exam.durationMinutes + ' دقيقة'],
    ['location_on', exam.room || 'القاعة غير محددة'],
  ];

  return (
    <section
      id="exam-feature"
      aria-labelledby="exam-feature-title"
      className="rounded-2xl border border-accent/20 bg-linear-to-br from-panel to-inset p-4 sm:p-6"
    >
      <div className="grid items-center gap-5 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-bold text-accent">
            {cancelled ? 'ملغى' : (examKinds[exam.kind] ?? 'امتحان')}{' '}
            {course && <bdi>· {course.code}</bdi>}
          </p>
          <h2
            id="exam-feature-title"
            tabIndex={-1}
            className="text-2xl font-black break-words sm:text-3xl"
          >
            {examTitle(exam)}
          </h2>
          <p className="flex flex-wrap gap-3 break-words text-sm text-muted">
            {info.map(([icon, value]) => (
              <span key={icon}>
                <Icon name={icon} /> {value}
              </span>
            ))}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-inset p-3">
          <div className="flex flex-wrap justify-between gap-2 text-sm font-bold">
            <h3 className="text-accent">العد التنازلي المباشر</h3>
            <p role="status" className="text-primary">
              {statusLabels[status]}
            </p>
          </div>
          {!cancelled && status !== 'invalid' && (
            <div
              role="timer"
              aria-label="الوقت المتبقي"
              dir="ltr"
              className="mt-3 grid grid-cols-4 gap-1.5"
            >
              {Object.entries(units).map(([key, label]) => (
                <div
                  key={key}
                  className="min-w-0 rounded-lg border border-accent/20 bg-panel py-2 text-center"
                >
                  <b
                    data-unit={key}
                    className="block break-all font-mono text-lg text-accent sm:text-2xl"
                  >
                    {String(clock[key]).padStart(2, '0')}
                  </b>
                  <small className="text-muted">{label}</small>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <p className="my-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="text-accent">
          {percent === null ? 'لا توجد مهام استعداد' : `الجاهزية ${percent}٪`}
        </span>
        <span className="text-amber-300">
          {Number.isFinite(exam.weightPercent)
            ? `الوزن من علامة المساق ${exam.weightPercent}٪`
            : 'الوزن غير محدد'}
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Action variant="primary" icon="sports_esports" onClick={onWarRoom}>
          دخول غرفة الاستعداد
        </Action>
        <Action icon="edit" onClick={onEdit}>
          تعديل
        </Action>
        <Action variant="danger" icon="delete" onClick={onDelete}>
          حذف
        </Action>
      </div>
    </section>
  );
}

// نحوّل الامتحانات إلى بطاقات باستخدام map ونمرّر اختيار الطالب إلى الصفحة.
export function ExamCards({ records, onSelect }) {
  return (
    <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
      {records.map((exam) => (
        <li
          key={exam.id}
          className="min-w-0 rounded-xl border border-line bg-panel p-3"
        >
          <h3 className="font-bold break-words">{examTitle(exam)}</h3>
          <p className="my-1 text-xs text-muted">
            {formatCampusTime(exam.startsAt)}{' '}
            {exam.status === 'cancelled' && '· ملغى'}
          </p>
          <Action
            aria-label={'عرض تفاصيل ' + examTitle(exam)}
            onClick={() => onSelect(exam.id)}
          >
            عرض التفاصيل
          </Action>
        </li>
      ))}
    </ul>
  );
}
