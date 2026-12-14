import { Link, useSearchParams } from 'react-router';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { PAGE_IDS, pageUrl } from '../../routes/routes.js';

const panel = 'rounded-2xl border border-white/5 bg-[#171b27] p-5';
const termNames = {
  'term-demo': 'الفصل التجريبي الأول',
  'term-demo-spring': 'الفصل التجريبي الثاني',
};
const states = { active: 'قيد الدراسة', planned: 'مخطط', completed: 'مكتمل' };

// UniversityJourneyPage — كومبوننت مسيرة التخرج. يحمّل ملف الطالب وتسجيلاته وامتحاناته ومساقاته قبل عرض المسيرة.
export default function UniversityJourneyPage() {
  // التسجيلات والامتحانات لازم تكون للحساب المفتوح.
  const { session } = useAuth();
  const userId = session.userId;
  const profile = useResource('profiles', { id: userId });
  const majors = useResource('majors');
  const enrollments = useResource('enrollments', { filters: { userId } });
  const courses = useResource('courses');
  const exams = useResource('exams', { filters: { userId } });
  const unavailable = [profile, majors, enrollments, courses].find(
    (resource) => !resource.data || resource.status === 'error',
  );

  if (unavailable) {
    return (
      <AsyncState status={unavailable.status} onRetry={unavailable.reload} />
    );
  }

  return (
    <Journey
      key={userId}
      year={profile.data.year}
      major={majors.data.find((item) => item.id === profile.data.majorId)}
      enrollments={enrollments.data}
      courses={courses.data}
      exams={exams.data ?? []}
    />
  );
}

// Journey — كومبوننت عرض المسيرة. يحسب الساعات، يحدد الفصل من الرابط أو التسجيلات، ويربط كل مساق بأقرب امتحان مجدول.
function Journey({ year, major, enrollments, courses, exams }) {
  const [searchParams, setSearchParams] = useSearchParams();

  // بنجمع الساعات الممنوحة للمساقات المكتملة مرة وحدة لكل مساق.
  const completedByCourse = new Map();
  for (const entry of enrollments) {
    if (entry.state !== 'completed' || !Number.isFinite(entry.awardedCredits))
      continue;
    const previous = completedByCourse.get(entry.courseId) ?? 0;
    completedByCourse.set(
      entry.courseId,
      Math.max(previous, entry.awardedCredits),
    );
  }
  const completedCredits = [...completedByCourse.values()].reduce(
    (sum, credits) => sum + credits,
    0,
  );
  const requiredCredits = major?.totalCredits ?? 0;
  const progress =
    requiredCredits > 0
      ? Math.min(100, (completedCredits / requiredCredits) * 100)
      : 0;

  // نختار الفصل من الرابط إذا كان مسجلاً للحساب، وإلا نعرض فصل المساقات النشطة.
  const termIds = [
    ...new Set(enrollments.map((entry) => entry.termId).filter(Boolean)),
  ];
  const requestedTerm = searchParams.get('termId');
  const currentTerm = enrollments.find(
    (entry) => entry.state === 'active' && entry.termId,
  )?.termId;
  const activeTerm = termIds.includes(requestedTerm)
    ? requestedTerm
    : (currentTerm ?? termIds[0]);
  const termEnrollments = enrollments.filter(
    (entry) => entry.termId === activeTerm,
  );

  // ترتيب الامتحانات تصاعدياً يخلّي أول تطابق هو أقرب موعد للمساق.
  const now = Date.now();
  const upcomingExams = exams
    .filter(
      (exam) =>
        exam.termId === activeTerm &&
        exam.status === 'scheduled' &&
        Date.parse(exam.startsAt) > now,
    )
    .sort(
      (first, second) =>
        Date.parse(first.startsAt) - Date.parse(second.startsAt),
    );

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#10131d] px-4 py-8 text-slate-100 md:px-7"
    >
      <div className="mx-auto max-w-6xl space-y-5">
        <header
          className={
            panel +
            ' grid gap-5 bg-linear-to-l from-[#1b2836] to-[#242333] md:grid-cols-[2fr_1fr] md:items-center'
          }
        >
          <div>
            <p className="mb-2 text-xs font-bold text-cyan-300">
              حملة المسار الأكاديمي • بيانات تجريبية
            </p>
            <h1 className="text-2xl font-extrabold md:text-4xl">
              مسيرة التخرج // الملحمة الأكاديمية
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              {major?.name.ar ?? 'التخصص غير محدد'} · السنة {year}
            </p>
          </div>
          <div className="rounded-xl bg-[#171b27] p-4">
            <h2 className="text-sm font-bold">تقدم التخرج</h2>
            {requiredCredits > 0 ? (
              <>
                <progress
                  className="mt-2 h-2 w-full accent-cyan-300"
                  value={progress}
                  max={100}
                  aria-label="تقدم التخرج"
                />
                <p className="mt-2 flex flex-wrap justify-between gap-2 text-sm">
                  <span>
                    <bdi>
                      {completedCredits} / {requiredCredits}
                    </bdi>{' '}
                    ساعة معتمدة
                  </span>
                  <bdi className="font-bold text-cyan-300">
                    {progress.toFixed(1)}%
                  </bdi>
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-300">
                ساعات الخطة غير متوفرة.
              </p>
            )}
          </div>
        </header>

        <section id="degree-map" className={panel}>
          <h2 className="text-lg font-bold">خريطة حملة العوالم الأكاديمية</h2>
          <p className="mt-1 text-sm text-slate-400">
            اختار فصل عشان تشوف المساقات المسجلة فيه.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {termIds.map((termId, index) => (
              <button
                key={termId}
                type="button"
                aria-pressed={activeTerm === termId}
                aria-controls="transcript"
                className="rounded-xl border border-white/10 bg-[#10131d] px-4 py-3 text-sm hover:border-cyan-300/50 aria-pressed:border-cyan-300 aria-pressed:text-cyan-300"
                onClick={() => {
                  const nextParams = new URLSearchParams(searchParams);
                  nextParams.set('termId', termId);
                  setSearchParams(nextParams, { preventScrollReset: true });
                }}
              >
                {termNames[termId] ?? 'الفصل ' + (index + 1)}
              </button>
            ))}
            {termIds.length === 0 && (
              <p className="text-sm text-slate-300">
                ما في فصول مسجلة لهذا الحساب.
              </p>
            )}
          </div>
        </section>

        <div className="grid items-start gap-5 xl:grid-cols-[2fr_1fr]">
          <section id="transcript" className={panel}>
            <h2 className="text-lg font-extrabold">السجل الأكاديمي</h2>
            {termEnrollments.length === 0 && (
              <p className="mt-3 text-sm text-slate-400">
                ما في مساقات لعرضها.
              </p>
            )}
            {/* نربط التسجيل ببيانات المساق، ونظهر زر الامتحان لو موجود إله. */}
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {termEnrollments.map((entry) => {
                const course = courses.find(
                  (item) => item.id === entry.courseId,
                );
                const exam = upcomingExams.find(
                  (item) => item.courseId === entry.courseId,
                );
                return (
                  <li
                    key={entry.id}
                    className="rounded-lg bg-[#202434] p-3 text-sm"
                  >
                    <p className="font-bold">
                      {course?.title.ar ?? 'مساق'} <bdi>{course?.code}</bdi>
                    </p>
                    <p className="mt-1 text-slate-300">
                      {states[entry.state] ?? 'الحالة غير متوفرة'}
                      {entry.state === 'completed' && (
                        <> · {entry.awardedCredits ?? 0} ساعة معتمدة</>
                      )}
                      {entry.grade && (
                        <>
                          {' '}
                          · <bdi>{entry.grade}</bdi>
                        </>
                      )}
                    </p>
                    {exam && (
                      <Link
                        className="mt-2 inline-block text-cyan-300 hover:underline"
                        to={pageUrl(PAGE_IDS.PAGE_EXAM_COUNTDOWN, {
                          query: { examId: exam.id },
                          section: 'war-room',
                        })}
                      >
                        عرض الامتحان
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <aside className="space-y-4">
            <section className={panel}>
              <h2 className="text-lg font-extrabold">
                إحصائيات تقدم الدرجة العلمية
              </h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <dt>الساعات المنجزة</dt>
                  <dd className="text-cyan-300">{completedCredits} ساعة</dd>
                </div>
                {requiredCredits > 0 && (
                  <div className="flex justify-between gap-2">
                    <dt>المتبقي للتخرج</dt>
                    <dd className="text-amber-300">
                      {Math.max(0, requiredCredits - completedCredits)} ساعة
                    </dd>
                  </div>
                )}
              </dl>
            </section>
            <section className={panel}>
              <h2 className="text-lg font-extrabold">المواد الاختيارية</h2>
              <Link
                className="btn-primary mt-3 inline-flex"
                to={pageUrl(PAGE_IDS.PAGE_DECISION_SIMULATOR, {
                  query: { mode: 'grades' },
                })}
              >
                محاكاة أثر المواد على المعدل
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
