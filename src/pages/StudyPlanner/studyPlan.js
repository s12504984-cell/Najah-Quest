import { STUDY_MODES } from '../../constants/domain.js';
import { campusDate } from '../../utils/dates.js';

export const STUDY_MODE_LABELS = Object.freeze({
  balanced: 'تركيز متوازن',
  deep: 'تركيز عميق',
  tactical: 'تركيز سريع',
});

const priority = { urgent: 0, normal: 1, low: 2 };

// تتكرر الجلسة إذا تطابق المساق واليوم ومصدر الدراسة، سواء كان امتحانًا أو مهمة.
export function sameSourceDay(first, second) {
  return (
    first.courseId === second.courseId &&
    first.plannedFor === second.plannedFor &&
    ((first.examId && first.examId === second.examId) ||
      (first.questId && first.questId === second.questId))
  );
}

// ننتقل يومًا واحدًا مع مراعاة تغيّر الشهر والسنة.
function nextDay(date) {
  const instant = new Date(date + 'T00:00:00Z');
  instant.setUTCDate(instant.getUTCDate() + 1);
  return instant.toISOString().slice(0, 10);
}

// نقترح حتى ثلاث جلسات، ونترك للطالب قرار حفظها.
export function generateStudyPlan({
  userId,
  courses,
  exams,
  quests,
  sessions = [],
  courseId = '',
  mode = 'balanced',
  now = Date.now(),
}) {
  if (!Object.hasOwn(STUDY_MODES, mode)) {
    return { blocks: [], notice: 'اختر وضع تركيز صالحًا.' };
  }
  // نستبعد المواعيد الماضية والمساقات غير المتاحة والبيانات الخاصة بحساب آخر.
  function isCandidate(item, deadline) {
    return (
      item.userId === userId &&
      (!courseId || item.courseId === courseId) &&
      courses.some(({ id }) => id === item.courseId) &&
      Date.parse(deadline) > now
    );
  }

  function byDate(a, b, field) {
    return (
      Date.parse(a[field]) - Date.parse(b[field]) || a.id.localeCompare(b.id)
    );
  }
  // نعطي الأولوية لأقرب امتحان، ثم نختار مهمة حسب الأولوية والموعد إن لم نجد امتحانًا.
  const exam = exams
    .filter(
      (item) => item.status === 'scheduled' && isCandidate(item, item.startsAt),
    )
    .sort((a, b) => byDate(a, b, 'startsAt'))[0];
  const source =
    exam ??
    quests
      .filter((item) => item.status !== 'done' && isCandidate(item, item.dueAt))
      .sort(
        (a, b) =>
          (priority[a.priority] ?? 1) - (priority[b.priority] ?? 1) ||
          byDate(a, b, 'dueAt'),
      )[0];

  if (!source)
    return {
      blocks: [],
      notice: 'أضف امتحانًا قادمًا أو مهمة مفتوحة بموعد قادم لاقتراح جلسات.',
    };

  const today = campusDate(now);
  const deadline = campusDate(exam ? source.startsAt : source.dueAt);
  const course = courses.find(({ id }) => id === source.courseId);
  const session = {
    userId,
    courseId: course.id,
    mode,
    status: 'planned',
    title: ('مراجعة ' + course.title.ar).slice(0, 120),
    durationMinutes: STUDY_MODES[mode].focusMinutes,
    [exam ? 'examId' : 'questId']: source.id,
  };
  const blocks = [];
  let day = today;
  // نملأ أيام التحضير بالترتيب ونستبعد الجلسات المحفوظة.
  while (blocks.length < 3 && (day === today || day < deadline)) {
    const candidate = { ...session, plannedFor: day };
    if (!sessions.some((saved) => sameSourceDay(candidate, saved)))
      blocks.push(candidate);
    day = nextDay(day);
  }

  return {
    blocks,
    notice: blocks.length
      ? `اقتراح تجريبي بناءً على ${exam ? 'موعد الامتحان الأقرب' : 'أولوية المهمة وموعدها'}.`
      : 'توجد جلسات محفوظة لهذا المصدر في أيام المراجعة المتاحة.',
  };
}
