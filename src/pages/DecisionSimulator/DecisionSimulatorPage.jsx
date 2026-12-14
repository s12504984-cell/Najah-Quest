import { useSave } from '../../hooks/useSave.js';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { PageContainer } from '../../components/shared/PageContainer.jsx';
import {
  Action,
  Field,
  Notice,
} from '../../components/shared/PageControls.jsx';
import { Panel } from '../../components/shared/Panel.jsx';
import { TERMS } from '../../constants/domain.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { PAGE_IDS, pageUrl } from '../../routes/routes.js';
import { scenarios } from '../../services/resources.js';
import { formatCampusTime } from '../../utils/dates.js';
import {
  currentDemoTerm,
  gradeKeys,
  gradeResult,
  previousGrades,
  startingMarks,
  validCredits,
  validMarks,
} from './gradeDraft.js';

const page = PAGE_IDS.PAGE_DECISION_SIMULATOR;
const number = new Intl.NumberFormat('ar-PS', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const terms = TERMS.map(({ id, label }) => [id, label.ar]);
const grades = gradeKeys.map((grade) => [
  grade,
  grade === 'W' ? 'انسحاب (W)' : grade,
]);

// ننسّق المعدّل للعرض فقط حتى تبقى قيمته الأصلية متاحة للحساب.
function gpa(value) {
  return Number.isFinite(value) ? number.format(value) : 'غير متاح';
}

// نميّز السيناريوهات المحفوظة باسم الفصل ووقت الحفظ.
function scenarioLabel(record) {
  const term = TERMS.find(({ id }) => id === record.termId);
  return term.label.ar + ' · ' + formatCampusTime(record.createdAt);
}

// نضع معرّف السيناريو في الرابط لفتحه مباشرة من السجل.
function scenarioLink(scenarioId) {
  return pageUrl(page, {
    query: { mode: 'grades', scenarioId },
    section: 'scenario-history',
  });
}

// نعرض نتيجة المحاكاة التي وصلتنا عبر props دون تغيير سجل الطالب.
function Results({ result, priorCredits }) {
  const { projectedGpa, earnedCredits } = result;
  return (
    <div className="rounded-2xl border border-primary/35 bg-gradient-to-br from-panel to-inset p-4 xl:col-start-2 xl:row-start-1">
      <h2 className="text-lg font-extrabold text-primary">
        المعدل المتوقع من ٤
      </h2>
      <output
        id="projected-gpa"
        className="block text-4xl font-black text-accent"
      >
        {gpa(projectedGpa)}
      </output>
      {projectedGpa === null && (
        <p className="text-sm text-muted">تظهر نتيجة عند وجود ساعات محتسبة.</p>
      )}
      <p className="mt-3 text-sm text-muted">
        ساعات سابقة {priorCredits.toLocaleString('ar-PS')} · ساعات السيناريو{' '}
        <strong id="projected-credits">
          {earnedCredits.toLocaleString('ar-PS')}
        </strong>
      </p>
    </div>
  );
}

// نحتفظ بمعرّف السيناريو المختار للمقارنة ونبحث عن نتيجته بين السجلات.
function ScenarioHistory({ source, records, currentGpa, onOpen }) {
  const [scenarioId, setScenarioId] = useState('');
  const selected = records.find(({ id }) => id === scenarioId);
  const savedGpa = selected?.result?.projectedGpa;
  const options = [
    ['', 'اختر سيناريو'],
    ...records.map((item) => [item.id, scenarioLabel(item)]),
  ];

  return (
    <div id="scenario-history" className="mt-5">
      <Panel title="سجل السيناريوهات والمقارنة">
        {records.length ? (
          <Field
            label="قارن بسيناريو محفوظ"
            id="compare-scenario"
            options={options}
            value={scenarioId}
            onChange={(event) => setScenarioId(event.target.value)}
          />
        ) : (
          <AsyncState status={source.status} onRetry={source.reload} />
        )}
        {selected && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              المعدل المحفوظ {gpa(savedGpa)}
              {Number.isFinite(savedGpa) && Number.isFinite(currentGpa) && (
                <bdi className="ms-2 text-accent">
                  · فرق المعدل {gpa(currentGpa - savedGpa)}
                </bdi>
              )}
            </p>
            <Link
              className="btn-secondary"
              to={scenarioLink(selected.id)}
              onClick={onOpen}
            >
              تحميل السيناريو
            </Link>
          </div>
        )}
      </Panel>
    </div>
  );
}

// هنا يجرّب الطالب علامات مختلفة ويرى أثرها على المعدّل قبل حفظ السيناريو.
function GradeWorkspace({
  userId,
  catalog,
  majors,
  enrollments,
  saved,
  query,
  hash,
}) {
  const navigate = useNavigate();
  // تبقى التعديلات في useState حتى يختار الطالب حفظها أو إعادة الضبط.
  const [edited, setEdited] = useState(null);
  const { pending: saving, result: savedId, error, run, clear } = useSave();
  const requestedId = query.get('scenarioId');
  const majorId = query.get('majorId');
  const courseId = query.get('courseId');
  const history = (saved.data ?? [])
    .filter((record) => TERMS.some(({ id }) => id === record.termId))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const requested = history.find(({ id }) => id === requestedId);
  const major = majors.find(({ id }) => id === (requested?.majorId ?? majorId));
  const prior = previousGrades(enrollments);
  // نستبعد المساقات المكتملة والساعات غير الصالحة ونراعي التخصص إن اختير.
  const courses = catalog.filter(
    ({ id, credits }) =>
      !prior.completedIds.has(id) &&
      validCredits(credits) &&
      (!major || major.courseIds.includes(id)),
  );
  const courseHint = courses.find(({ id }) => id === courseId)?.id;
  const restored = validMarks(requested?.marks, courses);
  // نستعيد السيناريو فقط إذا بقيت جميع علاماته صالحة للمساقات المتاحة.
  const canRestore =
    restored.length > 0 && restored.length === requested.marks.length;
  const initial = canRestore
    ? { termId: requested.termId, marks: restored }
    : termDraft(currentDemoTerm().id);
  // نعرض مسودة الطالب إن عدّلها، وإلا نستخدم القيم الأولية.
  const draft = edited ?? initial;
  const { termId, marks } = draft;
  const result = gradeResult(draft, courses, prior);
  const preview = savedId ?? (canRestore && !edited ? requested.id : null);
  // نستبعد المساقات المضافة مسبقًا من قائمة الاختيار لمنع تكرارها.
  const available = courses.filter(
    ({ id }) => !marks.some(({ courseId }) => courseId === id),
  );
  const warnings = [
    requestedId &&
      !requested &&
      saved.status !== 'error' &&
      'السيناريو المطلوب غير متاح لهذا الحساب.',
    requested && !canRestore && 'تعذّر تحميل مساقات السيناريو المحفوظ.',
    majorId &&
      !majors.some(({ id }) => id === majorId) &&
      'التخصص المطلوب غير متاح.',
    courseId &&
      !courseHint &&
      'المساق المطلوب غير متاح ضمن المساقات القابلة للمحاكاة.',
  ]
    .filter(Boolean)
    .join(' ');

  // نبدأ الفصل بعلامات افتراضية قابلة للتعديل.
  function termDraft(termId) {
    return {
      termId,
      marks: startingMarks(termId, courses, enrollments, courseHint),
    };
  }

  // أي تعديل جديد يلغي رسالة الحفظ السابقة حتى لا تظهر المسودة كأنها محفوظة.
  function update(next) {
    setEdited(next);
    clear();
  }

  // نطلب تأكيدًا عند مغادرة مسودة معدّلة لم تُحفظ بعد.
  function canLeave(message) {
    return !saving && (!edited || savedId || window.confirm(message));
  }

  // نلغي التعديلات ونزيل معرّف السيناريو من الرابط إن كان مفتوحًا.
  function reset() {
    if (!canLeave('هل تريد إعادة ضبط التعديلات؟')) return;
    update(null);
    if (requested)
      navigate(
        pageUrl(page, {
          query: { mode: 'grades', courseId: courseHint, majorId: major?.id },
          section: hash.slice(1),
        }),
        { replace: true },
      );
  }

  // نقرأ المساق من النموذج ونضيفه بعلامة افتراضية بعد التحقق من توفره.
  function addCourse(event) {
    event.preventDefault();
    const id = new FormData(event.currentTarget).get('courseId');
    if (!available.some((course) => course.id === id)) return;
    updateMarks([...marks, { courseId: id, grade: 'B' }]);
    event.currentTarget.reset();
  }

  function updateMarks(marks) {
    update({ ...draft, marks });
  }

  // تُنشئ map قائمة بعلامة معدّلة، وتستبعد filter المساق عند حذف علامته.
  function editGrade(id, grade) {
    const next = grade
      ? marks.map((mark) => (mark.courseId === id ? { ...mark, grade } : mark))
      : marks.filter((mark) => mark.courseId !== id);
    updateMarks(next);
  }

  // نحفظ التوقعات في سجل السيناريوهات دون تعديل علامات الطالب الفعلية.
  function saveScenario() {
    if (saving || preview || !marks.length) return;
    void run(async () => {
      const record = await scenarios.create({
        userId,
        mode: 'grades',
        termId,
        marks,
        result,
        createdAt: new Date().toISOString(),
        ...(major && { majorId: major.id }),
      });
      return record.id;
    });
  }

  // نمرّر معرّف السيناريو المحفوظ إلى مخطط الفصل لعرض أثره هناك.
  const previewLink =
    preview &&
    pageUrl(PAGE_IDS.PAGE_SEMESTER_PLANNER, {
      query: { scenarioId: preview },
      section: 'academic-plan',
    });
  return (
    <>
      {warnings && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-amber-400/10 p-3 text-sm text-amber-200"
        >
          {warnings}
        </p>
      )}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(16rem,1fr)]">
        <Results result={result} priorCredits={prior.priorCredits} />
        <div className="min-w-0 xl:col-start-1 xl:row-start-1">
          <Panel
            title="مساقات السيناريو"
            description="الانسحاب يستبعد المساق من المعدل والساعات."
          >
            <fieldset disabled={saving} className="grid min-w-0 gap-4">
              {major && (
                <strong className="text-sm text-accent">{major.name.ar}</strong>
              )}
              <Field
                label="الفصل الدراسي"
                id="simulation-term"
                options={terms}
                value={termId}
                onChange={(event) => {
                  if (canLeave('هل تريد استبدال التعديلات غير المحفوظة؟'))
                    update(termDraft(event.target.value));
                }}
              />
              {!marks.length && (
                <p className="text-sm text-muted">
                  أضف مساقًا لتجربة درجة جديدة.
                </p>
              )}
              <ul className="grid gap-2" aria-label="درجات مساقات السيناريو">
                {marks.map(({ courseId: id, grade }) => {
                  const course = courses.find((item) => item.id === id);
                  return (
                    <li
                      key={id}
                      className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-2 rounded-xl border border-line bg-inset/55 p-3 sm:grid-cols-[minmax(0,1fr)_8rem_auto]"
                    >
                      <div className="col-span-2 min-w-0 sm:col-span-1">
                        <h3 className="font-bold break-words">
                          {course.title.ar}
                        </h3>
                        <small className="text-muted">
                          <bdi className="text-accent">{course.code}</bdi> ·{' '}
                          {course.credits} ساعات معتمدة
                        </small>
                      </div>
                      <Field
                        label="الدرجة"
                        id={'grade-' + id}
                        aria-label={'درجة ' + course.title.ar}
                        value={grade}
                        options={grades}
                        onChange={(event) => editGrade(id, event.target.value)}
                      />
                      <Action
                        icon="close"
                        aria-label={'إزالة ' + course.title.ar}
                        onClick={() => editGrade(id)}
                      >
                        إزالة
                      </Action>
                    </li>
                  );
                })}
              </ul>
              {available.length > 0 && (
                <form
                  onSubmit={addCourse}
                  className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <Field
                    label="إضافة مساق"
                    name="courseId"
                    defaultValue=""
                    required
                    options={[
                      ['', 'اختر مساقًا'],
                      ...available.map(({ id, title }) => [id, title.ar]),
                    ]}
                  />
                  <Action icon="add" type="submit">
                    إضافة
                  </Action>
                </form>
              )}
              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                <Action
                  variant="primary"
                  icon="save"
                  disabled={!marks.length || Boolean(preview)}
                  onClick={saveScenario}
                >
                  {saving ? 'جارٍ الحفظ…' : 'حفظ السيناريو'}
                </Action>
                <Action icon="restart_alt" onClick={reset}>
                  إعادة الضبط
                </Action>
                {previewLink && (
                  <Link
                    className="btn-secondary"
                    to={previewLink}
                    onClick={(event) => {
                      if (
                        !window.confirm(
                          'هل تريد فتح معاينة السيناريو في مخطط الفصل؟',
                        )
                      )
                        event.preventDefault();
                    }}
                  >
                    معاينة في مخطط الفصل
                  </Link>
                )}
              </div>
              {savedId && <Notice>حُفظ السيناريو في السجل.</Notice>}
              {error && (
                <Notice error>تعذّر حفظ السيناريو. أعد المحاولة.</Notice>
              )}
            </fieldset>
          </Panel>
        </div>
      </div>
      <ScenarioHistory
        currentGpa={result.projectedGpa}
        records={history}
        source={saved}
        onOpen={(event) => {
          if (
            canLeave('هل تريد فتح السيناريو واستبدال التعديلات غير المحفوظة؟')
          )
            update(null);
          else event.preventDefault();
        }}
      />
    </>
  );
}

// تحمّل الصفحة البيانات وتعرض حالة الطلب قبل إظهار أدوات المحاكاة.
export default function DecisionSimulatorPage() {
  const {
    session: { userId },
  } = useAuth();
  const { search, hash } = useLocation();
  const query = new URLSearchParams(search);
  const courses = useResource('courses');
  const majors = useResource('majors');
  const enrollments = useResource('enrollments', { filters: { userId } });
  const saved = useResource('scenarios', {
    filters: { userId, mode: 'grades' },
  });
  // نحدّد الطلبات التي فشلت حتى نعيد محاولتها فقط.
  const inputs = [courses, majors, enrollments];
  const failed = inputs.filter(({ status }) => status === 'error');
  const waitingForScenario =
    query.has('scenarioId') && !saved.data && saved.status === 'loading';
  const ready = inputs.every(({ data }) => data) && !waitingForScenario;

  if (query.has('mode') && query.get('mode') !== 'grades') {
    query.set('mode', 'grades');
    return (
      <Navigate to={pageUrl(page, { query, section: hash.slice(1) })} replace />
    );
  }
  return (
    <PageContainer
      title="محاكي القرارات الأكاديمية"
      subtitle="جرّب أثر الدرجات على المعدل التراكمي باستخدام الساعات المعتمدة والسجل التجريبي."
    >
      {failed.length > 0 && (
        <AsyncState
          status="error"
          message="تعذّر جلب بيانات المحاكاة."
          onRetry={() => failed.forEach(({ reload }) => void reload())}
        />
      )}
      {!ready && !failed.length && <AsyncState status="loading" />}
      {ready && (
        <GradeWorkspace
          key={search}
          userId={userId}
          catalog={courses.data}
          majors={majors.data}
          enrollments={enrollments.data}
          saved={saved}
          query={query}
          hash={hash}
        />
      )}
    </PageContainer>
  );
}
