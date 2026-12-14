import { GRADE_POINTS, TERMS } from '../../constants/domain.js';
import { projectGpa } from '../../utils/calculations.js';
import { campusDate } from '../../utils/dates.js';

export const gradeKeys = Object.keys(GRADE_POINTS);

// نختار الفصل الذي يشمل تاريخ اليوم، أو أول فصل تجريبي عند عدم التطابق.
export function currentDemoTerm() {
  const today = campusDate();
  return (
    TERMS.find(
      ({ startsOn, endsOn }) => startsOn <= today && today <= endsOn,
    ) ?? TERMS[0]
  );
}

// نحسب النقاط السابقة بضرب نقاط كل علامة في عدد الساعات المعتمدة للمساق.
export function previousGrades(enrollments) {
  const completedIds = new Set();
  let priorCredits = 0;
  let priorQualityPoints = 0;
  for (const enrollment of enrollments) {
    if (enrollment.state !== 'completed') continue;
    completedIds.add(enrollment.courseId);
    const points = GRADE_POINTS[enrollment.grade];
    if (!Number.isFinite(points) || !validCredits(enrollment.awardedCredits))
      continue;
    priorCredits += enrollment.awardedCredits;
    priorQualityPoints += enrollment.awardedCredits * points;
  }
  return { completedIds, priorCredits, priorQualityPoints };
}

// نتحقق من نطاق الساعات قبل إدخالها في حساب المعدّل.
export function validCredits(credits) {
  return Number.isInteger(credits) && credits > 0 && credits <= 12;
}

// نبدأ بمساقات الفصل النشطة والمخططة ونضم المساق القادم من الرابط إن كان متاحًا.
export function startingMarks(termId, courses, enrollments, courseHint) {
  const active = enrollments.filter(
    (item) =>
      item.termId === termId && ['planned', 'active'].includes(item.state),
  );
  return courses
    .filter(
      ({ id }) =>
        id === courseHint || active.some((item) => item.courseId === id),
    )
    .map(({ id }) => ({ courseId: id, grade: 'B' }));
}

// نتجاهل العلامات غير المعروفة والمساقات المكررة عند قراءة سيناريو محفوظ.
export function validMarks(marks, courses) {
  if (!Array.isArray(marks)) return [];
  const valid = [];
  for (const mark of marks) {
    if (!mark || !gradeKeys.includes(mark.grade)) continue;
    if (!courses.some(({ id }) => id === mark.courseId)) continue;
    if (!valid.some(({ courseId }) => courseId === mark.courseId))
      valid.push({ courseId: mark.courseId, grade: mark.grade });
  }
  return valid;
}

// نرسل العلامات المتوقعة مع النقاط والساعات السابقة لحساب المعدّل التراكمي.
export function gradeResult(draft, courses, prior) {
  // نقرأ الساعات من المساق ونحفظ في السيناريو درجة المساق ومعرّفه فقط.
  const marks = draft.marks.map((item) => ({
    ...item,
    credits: courses.find((course) => course.id === item.courseId)?.credits,
  }));
  return projectGpa({
    priorCredits: prior.priorCredits,
    priorQualityPoints: prior.priorQualityPoints,
    marks,
  });
}
