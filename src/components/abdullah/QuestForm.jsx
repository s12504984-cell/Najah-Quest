import { useState } from 'react';
import { FormField as Field } from '../shared/FormField.jsx';
import { makeInstant, toLocalDate, toLocalTime } from './pageDates.js';

export const STATUS = { todo: 'للإنجاز', doing: 'قيد التنفيذ', done: 'مكتملة' };
export const PRIORITY = { urgent: 'عاجلة', normal: 'عادية', low: 'منخفضة' };

// نموذج إضافة/تعديل مهمة أكاديمية
export default function QuestForm({
  courses,
  pending,
  initial,
  defaultCourse,
  onSave,
  onDelete,
  onCancel,
}) {
  const [f, setF] = useState(() =>
    initial
      ? {
          title: initial.title,
          courseId: initial.courseId,
          priority: initial.priority,
          status: initial.status,
          date: toLocalDate(initial.dueAt),
          time: toLocalTime(initial.dueAt),
          notes: initial.notes || '',
        }
      : {
          title: '',
          courseId: defaultCourse || courses[0]?.id || '',
          priority: 'normal',
          status: 'todo',
          date: '',
          time: '23:59',
          notes: '',
        },
  );
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (ev) => {
    ev.preventDefault();
    const e = {};
    const title = f.title.trim();
    if (!title) e.title = 'عنوان المهمة مطلوب';
    else if (title.length > 120) e.title = 'الحد الأقصى 120 حرفاً';
    const dueAt = makeInstant(f.date, f.time || '23:59');
    if (!dueAt) e.date = 'اختر تاريخاً ووقتاً صالحين بتوقيت الجامعة';
    if (f.notes.length > 1000) e.notes = 'الملاحظات طويلة جداً (1000 حرف)';
    setErrors(e);
    if (Object.keys(e).length) return;
    onSave({
      title,
      courseId: f.courseId,
      priority: f.priority,
      status: f.status,
      notes: f.notes.trim(),
      dueAt,
    });
  };

  return (
    <form onSubmit={submit} noValidate>
      <Field id="qf-title" label="عنوان المهمة" error={errors.title}>
        <input
          id="qf-title"
          className="field-control"
          value={f.title}
          onChange={set('title')}
          maxLength={130}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id="qf-course" label="المساق">
          <select
            id="qf-course"
            className="field-control"
            value={f.courseId}
            onChange={set('courseId')}
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}
              </option>
            ))}
          </select>
        </Field>
        <Field id="qf-priority" label="الأولوية">
          <select
            id="qf-priority"
            className="field-control"
            value={f.priority}
            onChange={set('priority')}
          >
            {Object.entries(PRIORITY).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field id="qf-date" label="تاريخ الاستحقاق" error={errors.date}>
          <input
            id="qf-date"
            type="date"
            className="field-control"
            value={f.date}
            onChange={set('date')}
          />
        </Field>
        <Field id="qf-time" label="الوقت">
          <input
            id="qf-time"
            type="time"
            className="field-control"
            value={f.time}
            onChange={set('time')}
          />
        </Field>
      </div>
      {initial && (
        <Field id="qf-status" label="الحالة">
          <select
            id="qf-status"
            className="field-control"
            value={f.status}
            onChange={set('status')}
          >
            {Object.entries(STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field id="qf-notes" label="ملاحظات" error={errors.notes}>
        <textarea
          id="qf-notes"
          rows={3}
          className="field-control"
          value={f.notes}
          onChange={set('notes')}
        />
      </Field>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending || !courses.length}
          className="btn-primary"
        >
          {initial ? 'حفظ' : 'إضافة المهمة'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          إلغاء
        </button>
        {initial && !confirm && (
          <button
            type="button"
            className="btn-danger mr-auto"
            onClick={() => setConfirm(true)}
          >
            حذف
          </button>
        )}
        {initial && confirm && (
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
