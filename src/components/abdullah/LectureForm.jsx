import { useState } from 'react';
import { FormField as Field } from '../shared/FormField.jsx';
import {
  makeInstant,
  toLocalDate,
  toLocalTime,
  minutesBetween,
  isScheduleDay,
  isScheduleTime,
} from './pageDates.js';

const KINDS = {
  lecture: 'محاضرة',
  lab: 'مختبر',
  office: 'ساعة مكتبية',
  event: 'فعالية',
};
export { KINDS };

// نموذج إضافة/تعديل محاضرة مع التحقق من المدخلات
export default function LectureForm({
  courses,
  pending,
  initial,
  defaultDate,
  lectures,
  onSave,
  onDelete,
  onCancel,
}) {
  const editing = Boolean(initial);
  const [f, setF] = useState(() =>
    initial
      ? {
          courseId: initial.courseId,
          title: initial.title,
          date: toLocalDate(initial.startsAt),
          start: toLocalTime(initial.startsAt),
          end: toLocalTime(initial.endsAt),
          room: initial.room,
          kind: initial.kind,
        }
      : {
          courseId: courses[0]?.id || '',
          title: '',
          date: defaultDate,
          start: '09:00',
          end: '10:30',
          room: '',
          kind: 'lecture',
        },
  );
  const [errors, setErrors] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  function validate() {
    const e = {};
    const title = f.title.trim();
    if (!title || title.length > 120) e.title = 'العنوان مطلوب (1–120 حرفاً)';
    if (!f.room.trim()) e.room = 'القاعة مطلوبة';
    if (!f.date) e.date = 'التاريخ مطلوب';
    else if (!isScheduleDay(f.date)) e.date = 'اختر يوماً من الأحد إلى الخميس';
    if (!f.start || !f.end) e.end = 'الوقت مطلوب';
    let startsAt;
    let endsAt;
    if (f.date && f.start && f.end) {
      startsAt = makeInstant(f.date, f.start);
      endsAt = makeInstant(f.date, f.end);
      const mins = minutesBetween(startsAt, endsAt);
      if (!startsAt || !endsAt) e.end = 'اختر وقتاً صالحاً بتوقيت الجامعة';
      else if (mins <= 0) e.end = 'يجب أن ينتهي الوقت بعد وقت البداية';
      else if (!isScheduleTime(f.start, f.end))
        e.end = 'ساعات الجدول من 08:00 إلى 18:00';
      else {
        // تعارض: بداية < نهاية الآخر ونهاية > بداية الآخر (التلامس مسموح)
        const clash = lectures.find(
          (l) =>
            l.id !== initial?.id &&
            Date.parse(startsAt) < Date.parse(l.endsAt) &&
            Date.parse(endsAt) > Date.parse(l.startsAt),
        );
        if (clash) e.end = `يتعارض مع: ${clash.title}`;
      }
    }
    setErrors(e);
    return Object.keys(e).length ? null : { startsAt, endsAt, title };
  }
  const submit = (ev) => {
    ev.preventDefault();
    const v = validate();
    if (v)
      onSave({
        courseId: f.courseId,
        title: v.title,
        startsAt: v.startsAt,
        endsAt: v.endsAt,
        room: f.room.trim(),
        kind: f.kind,
      });
  };

  return (
    <form onSubmit={submit} noValidate>
      <Field id="lf-course" label="المساق">
        <select
          id="lf-course"
          className="field-control"
          value={f.courseId}
          onChange={set('courseId')}
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.title.ar}
            </option>
          ))}
        </select>
      </Field>
      <Field id="lf-title" label="العنوان" error={errors.title}>
        <input
          id="lf-title"
          className="field-control"
          value={f.title}
          onChange={set('title')}
          maxLength={120}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id="lf-date" label="التاريخ" error={errors.date}>
          <input
            id="lf-date"
            type="date"
            className="field-control"
            value={f.date}
            onChange={set('date')}
          />
        </Field>
        <Field id="lf-kind" label="النوع">
          <select
            id="lf-kind"
            className="field-control"
            value={f.kind}
            onChange={set('kind')}
          >
            {Object.entries(KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field id="lf-start" label="البداية">
          <input
            id="lf-start"
            type="time"
            className="field-control"
            value={f.start}
            onChange={set('start')}
          />
        </Field>
        <Field id="lf-end" label="النهاية" error={errors.end}>
          <input
            id="lf-end"
            type="time"
            className="field-control"
            value={f.end}
            onChange={set('end')}
          />
        </Field>
      </div>
      <Field id="lf-room" label="القاعة" error={errors.room}>
        <input
          id="lf-room"
          className="field-control"
          value={f.room}
          onChange={set('room')}
          maxLength={60}
        />
      </Field>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending || !courses.length}
          className="btn-primary"
        >
          {editing ? 'حفظ التعديلات' : 'إضافة المحاضرة'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          إلغاء
        </button>
        {editing && !confirmDelete && (
          <button
            type="button"
            className="btn-danger mr-auto"
            onClick={() => setConfirmDelete(true)}
          >
            حذف
          </button>
        )}
        {editing && confirmDelete && (
          <button
            type="button"
            className="btn-danger mr-auto"
            disabled={pending}
            onClick={() => onDelete(initial.id)}
          >
            تأكيد الحذف
          </button>
        )}
      </div>
    </form>
  );
}
