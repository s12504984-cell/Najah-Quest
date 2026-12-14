import { useSave } from '../../hooks/useSave.js';
import { useState } from 'react';
import { Dialog } from '../../components/shared/Dialog.jsx';
import {
  Action,
  Fields,
  Notice,
} from '../../components/shared/PageControls.jsx';
import { TERMS } from '../../constants/domain.js';
import { campusDateTimeInput, parseCampusDateTime } from '../../utils/dates.js';
import { examKinds, examTitle } from './examDetails.js';

const terms = TERMS.map(({ id, label }) => [id, label.ar]);
const statuses = [
  ['scheduled', 'مجدول'],
  ['cancelled', 'ملغى'],
];

// يستخدم النموذج نفسه للإضافة والتعديل، ويمرّر البيانات للصفحة عبر onSave.
export function ExamEditor({ exam, term, courses, onSave, onClose }) {
  const initial = campusDateTimeInput(exam?.startsAt);
  const [localTime, setLocalTime] = useState(initial);
  const [message, setMessage] = useState('');
  const { pending: busy, error, run, clear } = useSave();
  const time = parseCampusDateTime(localTime);
  // قد يتكرر وقت محلي عند تغيير التوقيت، لذلك نحتفظ بفرق التوقيت للموعد الأصلي.
  const ambiguous = time.status === 'ambiguous';
  const storedOffset =
    exam && ambiguous && initial === localTime
      ? time.offsets.find(
          (offset) =>
            Date.parse(parseCampusDateTime(localTime, offset).iso) / 60_000 ===
            Math.floor(Date.parse(exam.startsAt) / 60_000),
        )
      : '';

  // نمنع الإرسال التقليدي للنموذج ونقرأ الحقول باستخدام FormData.
  function save(event) {
    event.preventDefault();
    if (busy) return;
    const {
      localTime: input,
      offset,
      ...data
    } = Object.fromEntries(new FormData(event.currentTarget));
    data.title = data.title.trim();
    if (!data.title) return setMessage('أدخل عنوانًا للامتحان.');
    if (ambiguous && !offset) return setMessage('اختر إحدى إزاحتي التوقيت.');

    const parsed = parseCampusDateTime(input, offset).iso;
    if (!parsed)
      return setMessage('أدخل تاريخًا ووقتًا صالحين بتوقيت الحرم الجامعي.');
    // نحتفظ بالوقت الأصلي إذا عدّل الطالب تفاصيل أخرى فقط.
    const sameTime =
      exam && initial === input && (!ambiguous || storedOffset === offset);
    data.startsAt = sameTime ? exam.startsAt : parsed;
    data.status ??= 'scheduled';
    const changed = !sameTime || exam?.status !== 'scheduled';
    if (
      changed &&
      data.status === 'scheduled' &&
      Date.parse(data.startsAt) <= Date.now()
    )
      return setMessage('اختر موعدًا بعد الوقت الحالي.');

    data.courseId = exam?.courseId ?? data.courseId;
    data.durationMinutes = Number(data.durationMinutes);
    data.room = data.room.trim();
    if (data.weightPercent !== '')
      data.weightPercent = Number(data.weightPercent);
    else if (Number.isFinite(exam?.weightPercent)) data.weightPercent = null;
    else delete data.weightPercent;
    void run(() => onSave(data));
  }

  const options = courses.map(({ id, title, code }) => [
    id,
    title.ar + ' (' + code + ')',
  ]);
  const values = {
    durationMinutes: 90,
    weightPercent: '',
    room: '',
    courseId: '',
    kind: 'midterm',
    ...exam,
    title: exam ? examTitle(exam) : '',
    termId: exam?.termId ?? term ?? TERMS[0].id,
    offset: storedOffset ?? '',
  };
  const rows = [
    ['title', 'عنوان الامتحان', { maxLength: 120, wide: true }],
    [
      'courseId',
      'المساق',
      { options: [['', 'اختر المساق'], ...options], disabled: Boolean(exam) },
    ],
    ['termId', 'الفترة الدراسية', { options: terms }],
    [
      'localTime',
      'موعد الامتحان بتوقيت الحرم الجامعي',
      {
        type: 'datetime-local',
        value: localTime,
        onChange: (event) => setLocalTime(event.target.value),
      },
    ],
  ];
  if (ambiguous)
    rows.push([
      'offset',
      'إزاحة التوقيت عن غرينتش',
      {
        key: localTime,
        dir: 'ltr',
        options: [
          ['', 'اختر الإزاحة'],
          ...time.offsets.map((offset) => [offset, 'UTC' + offset]),
        ],
      },
    ]);
  rows.push(
    ['durationMinutes', 'المدة بالدقائق', { type: 'number', min: 1, max: 480 }],
    ['room', 'القاعة', { required: false }],
    [
      'weightPercent',
      'الوزن من علامة المساق (%)',
      { type: 'number', min: 0, max: 100, step: 'any', required: false },
    ],
    ['kind', 'النوع', { options: Object.entries(examKinds) }],
  );
  if (exam) rows.push(['status', 'حالة الجدولة', { options: statuses }]);
  return (
    <Dialog
      open
      title={exam ? 'تعديل الامتحان' : 'إضافة امتحان'}
      onClose={() => !busy && onClose()}
    >
      <form
        onSubmit={save}
        onChange={() => {
          clear();
          setMessage('');
        }}
      >
        <Fields rows={rows} values={values} prefix="exam-" disabled={busy}>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Action type="submit" variant="primary">
              {busy ? 'جارٍ الحفظ…' : 'حفظ الامتحان'}
            </Action>
            <Action onClick={onClose}>إلغاء</Action>
          </div>
        </Fields>
        <Notice error>
          {error
            ? 'تعذّر حفظ الامتحان. بقيت المدخلات متاحة لإعادة المحاولة.'
            : message}
        </Notice>
      </form>
    </Dialog>
  );
}
