export const examKinds = {
  midterm: 'امتحان نصفي',
  final: 'امتحان نهائي',
  quiz: 'اختبار قصير',
  other: 'امتحان آخر',
};

export const defaultPrep = [
  {
    id: 'prep-review',
    label: { ar: 'راجع ملاحظات المساق', en: 'Review course notes' },
    checked: false,
  },
  {
    id: 'prep-practice',
    label: { ar: 'حل مسائل تدريبية', en: 'Solve practice questions' },
    checked: false,
  },
];

export function examTitle(exam) {
  return exam.translation?.ar || exam.title;
}

export function readiness(exam) {
  const items = exam.prep ?? [];
  return items.length
    ? Math.round(
        (items.filter((item) => item.checked).length / items.length) * 100,
      )
    : null;
}

export function isUpcoming(exam, now) {
  return exam.status === 'scheduled' && Date.parse(exam.startsAt) > now;
}

export function examEnd(exam) {
  return Date.parse(exam.startsAt) + exam.durationMinutes * 60_000;
}
