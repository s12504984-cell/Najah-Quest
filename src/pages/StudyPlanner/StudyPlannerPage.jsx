import { useSave } from '../../hooks/useSave.js';
import { useStudyTimer } from '../../hooks/useStudyTimer.js';
import { STUDY_MODES } from '../../constants/domain.js';
import { useEffect, useRef, useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { Dialog } from '../../components/shared/Dialog.jsx';
import { Icon } from '../../components/shared/Icon.jsx';
import { PageContainer } from '../../components/shared/PageContainer.jsx';
import {
  Action,
  Field,
  Fields,
  Notice,
} from '../../components/shared/PageControls.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { PAGE_IDS, pageUrl } from '../../routes/routes.js';
import { claimReward } from '../../services/claims.js';
import { studySessions } from '../../services/resources.js';
import { campusDate, formatCampusTime } from '../../utils/dates.js';
import { FocusTimer } from './FocusTimer.jsx';
import {
  generateStudyPlan,
  sameSourceDay,
  STUDY_MODE_LABELS as modes,
} from './studyPlan.js';

const card = 'min-w-0 rounded-xl border border-line bg-panel p-4';
const modeOptions = Object.entries(modes);

// نفضّل العنوان العربي إذا كانت للجلسة ترجمة.
function titleOf(item) {
  return item.translation?.ar ?? item.title;
}

// نربط المكافأة بمعرّف الجلسة حتى لا يحصل الطالب على النقاط مرتين.
function award(item) {
  return claimReward({
    userId: item.userId,
    sourceKey: 'study-' + item.id,
    xp: 20,
    localDate: campusDate(item.completedAt),
  });
}

// نستخدم الحقول نفسها للمسودة الجديدة ولتعديل جلسة محفوظة.
function SessionFields({ item, options, pending }) {
  const rows = [
    ['title', 'عنوان الجلسة', { maxLength: 120, wide: true, autoFocus: true }],
    ['plannedFor', 'يوم الجلسة', { type: 'date' }],
    [
      'durationMinutes',
      'مدة التركيز بالدقائق',
      { type: 'number', min: 1, max: 120 },
    ],
    ['courseId', 'المساق', { options }],
    ['mode', 'نمط التركيز', { options: modeOptions }],
  ];
  return (
    <Fields
      rows={rows}
      values={{ ...item, title: titleOf(item) }}
      disabled={pending}
    />
  );
}

// نصفّي المواعيد حسب المساق ثم نرتّبها لنربط الطالب بأقرب امتحان ومحاضرة.
function UpcomingLinks({ exams, lectures, courseId }) {
  function next(rows) {
    return rows
      .filter(
        (item) =>
          (!courseId || item.courseId === courseId) &&
          Date.parse(item.startsAt) > Date.now(),
      )
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];
  }
  const exam = next(exams.filter(({ status }) => status === 'scheduled'));
  const lecture = next(lectures);
  const links = [
    [
      'أقرب امتحان',
      exam,
      exam &&
        pageUrl(PAGE_IDS.PAGE_EXAM_COUNTDOWN, {
          query: { examId: exam.id },
          section: 'war-room',
        }),
    ],
    [
      'أقرب محاضرة',
      lecture,
      lecture &&
        pageUrl(PAGE_IDS.PAGE_WEEKLY_SCHEDULE, {
          query: { lectureId: lecture.id, date: campusDate(lecture.startsAt) },
          section: 'lecture-details',
        }),
    ],
  ];
  return (
    <ul className="space-y-1 rounded-xl border border-line bg-panel p-3 text-sm break-words text-muted">
      {links.map(([label, item, url]) => (
        <li key={label}>
          <strong>{label}</strong> ·{' '}
          {item ? (
            <>
              <Link className="font-bold text-primary hover:underline" to={url}>
                {titleOf(item)}
              </Link>{' '}
              · {formatCampusTime(item.startsAt)}
            </>
          ) : (
            'لا يوجد موعد قادم لهذا الاختيار.'
          )}
        </li>
      ))}
    </ul>
  );
}

// تجمع الصفحة بين اقتراح خطة، وحفظ الجلسات، وتشغيل مؤقّت الجلسة المختارة.
export default function StudyPlannerPage() {
  const {
    session: { userId },
  } = useAuth();
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  // نقرأ المساق والجلسة من الرابط حتى يبقى الاختيار عند تحديث الصفحة.
  const query = new URLSearchParams(search);
  const sessionId = query.get('sessionId');
  const courseId = query.get('courseId') ?? '';
  const filters = { userId };
  // دليل المساقات مشترك، أما الجلسات والمواعيد فنطلبها لحساب الطالب الحالي.
  const catalog = useResource('courses');
  const lectures = useResource('lectures', { filters });
  const exams = useResource('exams', { filters });
  const quests = useResource('quests', { filters });
  const sessions = useResource('studySessions', { filters });
  const { data: claims } = useResource('claims', { filters });
  const { data: profile } = useResource('profiles', { id: userId });
  // نحفظ اختيارات المستخدم مؤقتًا في useState حتى تظهر التعديلات قبل الحفظ.
  const [mode, setMode] = useState('balanced');
  const [drafts, setDrafts] = useState([]);
  const [editor, setEditor] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const { pending, run } = useSave();
  const recovered = useRef(false);

  const courses = catalog.data ?? [];
  const options = courses.map(({ id, title }) => [id, title.ar]);
  const rows = sessions.data ?? [];
  const editingDraft = drafts.some(({ id }) => id === editor?.id);
  const filter = courses.some(({ id }) => id === courseId) ? courseId : '';
  const visible = rows.filter((item) => !filter || item.courseId === filter);
  const bound = rows.find(
    ({ id, status }) => id === sessionId && status === 'planned',
  );
  const currentMode = Object.hasOwn(modes, bound?.mode) ? bound.mode : mode;
  const startRequest = bound && state?.timerStart;
  const { breakMinutes } = STUDY_MODES[currentMode];
  const focusMinutes =
    bound?.durationMinutes ?? STUDY_MODES[currentMode].focusMinutes;
  // نبدأ المؤقّت تلقائيًا عند طلب البدء، ونتجنب إعادة تشغيله عند الرجوع بالمتصفح.
  const timer = useStudyTimer(
    {
      focusMinutes,
      breakMinutes,
      selection: startRequest || bound?.id || mode,
    },
    Boolean(startRequest) && navigationType === 'PUSH',
  );
  const { pause } = timer;
  const running = timer.status === 'running';

  // عند الرجوع أو التقدّم نوقف المؤقّت مؤقتًا، ونزيل المستمع عند مغادرة الصفحة.
  useEffect(() => {
    window.addEventListener('popstate', pause);
    return () => window.removeEventListener('popstate', pause);
  }, [pause]);
  const today = campusDate();
  const completed = rows.filter(({ status }) => status === 'done');
  // نجمع مدة الجلسات التي أكملها الطالب اليوم حسب توقيت الجامعة.
  const todayMinutes = completed.reduce(
    (total, item) =>
      campusDate(item.completedAt) === today
        ? total + item.durationMinutes
        : total,
    0,
  );
  const done = visible.filter(({ status }) => status === 'done').length;
  const failed = [catalog, lectures, exams, quests].filter(
    ({ status }) => status === 'error',
  );
  const ready = [exams, quests, sessions].every(({ status }) =>
    ['ready', 'empty'].includes(status),
  );
  const invalid =
    sessionId && sessions.data && !bound
      ? 'sessionId'
      : courseId && catalog.data && !filter
        ? 'courseId'
        : '';

  // نفحص مرة واحدة الجلسات المكتملة التي حُفظت دون تسجيل مكافأتها.
  useEffect(() => {
    if (recovered.current || !claims || !sessions.data) return;
    recovered.current = true;
    for (const item of sessions.data) {
      if (item.status !== 'done' || !item.completedAt) continue;
      if (!claims.some(({ sourceKey }) => sourceKey === 'study-' + item.id))
        award(item).catch(() => show('تعذّر استعادة نقاط جلسة مكتملة.', true));
    }
  }, [claims, sessions.data]);

  function show(text, error = false) {
    setFeedback({ text, error });
  }

  // نغيّر اختيارًا واحدًا في الرابط ونحتفظ بباقي الإعدادات.
  function changeQuery(name, value, { timerStart, replace = true } = {}) {
    if (value) query.set(name, value);
    else query.delete(name);
    navigate(
      { pathname, search: query.toString(), hash },
      {
        replace,
        state: { timerStart: name === 'courseId' ? startRequest : timerStart },
      },
    );
  }

  // تغيير نمط الدراسة يفصل المؤقّت عن الجلسة السابقة بعد تأكيد الطالب إذا كان يعمل.
  function selectMode(next) {
    if (next === currentMode && !bound) return;
    if (running && !window.confirm('هل تريد إيقاف المؤقت وتبديل النمط؟'))
      return;
    setMode(next);
    if (sessionId) changeQuery('sessionId', '', { replace: false });
  }

  // نمرّر طلب بدء جديدًا مع الرابط حتى لو اختار الطالب الجلسة نفسها مرة أخرى.
  function startSession(item) {
    if (running && !window.confirm('هل تريد إيقاف المؤقت وتحميل هذه الجلسة؟'))
      return;
    changeQuery('sessionId', item.id, {
      replace: false,
      timerStart: crypto.randomUUID(),
    });
    document.getElementById('timer')?.scrollIntoView({ block: 'start' });
  }

  // نولّد اقتراحات يمكن مراجعتها وتعديلها قبل إرسالها إلى الخادم.
  function generate() {
    if (
      drafts.length &&
      !window.confirm('هل تريد استبدال المسودات غير المحفوظة؟')
    )
      return;
    const { blocks, notice } = generateStudyPlan({
      userId,
      courses,
      exams: exams.data,
      quests: quests.data,
      sessions: rows,
      courseId: filter,
      mode: currentMode,
    });
    setDrafts(
      blocks.map((item) => ({ ...item, id: 'study-' + crypto.randomUUID() })),
    );
    show(notice);
  }

  // نوحّد طريقة عرض أخطاء الحفظ بدل تكرارها مع كل عملية.
  function write(action, error) {
    setFeedback(null);
    return run(action, () => show(error, true));
  }

  function edit(item) {
    setFeedback(null);
    setEditor(item);
  }

  // نمنع إعادة تحميل الصفحة عند الإرسال ثم نتحقق من العنوان والتاريخ والتكرار.
  function save(event) {
    event.preventDefault();
    if (pending) return;
    const item = editor;
    const draft = editingDraft;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    fields.title = fields.title.trim();
    fields.durationMinutes = Number(fields.durationMinutes);
    if (
      !fields.title ||
      (fields.plannedFor < today &&
        (draft || fields.plannedFor !== item.plannedFor))
    )
      return show('أدخل عنوانًا ويومًا صالحين للجلسة.', true);

    const changedTimer =
      fields.durationMinutes !== item.durationMinutes ||
      fields.mode !== item.mode;
    if (
      running &&
      bound?.id === item.id &&
      changedTimer &&
      !window.confirm('هل تريد حفظ التغيير وإعادة ضبط المؤقت؟')
    )
      return;

    for (const [key, source] of [
      ['examId', exams.data],
      ['questId', quests.data],
    ]) {
      if (!item[key]) continue;
      const sameCourse = item.courseId === fields.courseId;
      if (sameCourse && (!source || source.some(({ id }) => id === item[key])))
        fields[key] = item[key];
      else if (!draft) fields[key] = null;
    }
    if (
      (draft || fields.plannedFor !== item.plannedFor) &&
      rows.some((row) => row.id !== item.id && sameSourceDay(fields, row))
    )
      return show('توجد جلسة لهذا المصدر في هذا اليوم. اختر يومًا آخر.', true);

    // ننشئ سجلًا للمسودة، أما الجلسة المحفوظة فنحدّث حقولها فقط.
    void write(async () => {
      if (draft) {
        await studySessions.create({ ...fields, id: item.id, userId });
        setDrafts((list) => list.filter(({ id }) => id !== item.id));
      } else {
        if (fields.title === titleOf(item)) fields.title = item.title;
        else if (item.translation) fields.translation = null;
        await studySessions.patch(item.id, fields);
      }
      setEditor(null);
      show('حُفظت الجلسة بنجاح.');
    }, 'تعذّر حفظ الجلسة. حاول مرة أخرى.');
  }

  // نقرأ آخر حالة للجلسة ونسجّل إكمالها قبل طلب المكافأة.
  function finish(item) {
    if (pending || !window.confirm('هل تريد تسجيل هذه الجلسة كمكتملة؟')) return;
    void write(async () => {
      let record = await studySessions.get(item.id);
      if (record.userId !== userId) throw new Error('الجلسة غير متاحة.');
      if (record.status === 'done') void sessions.reload();
      else
        record = await studySessions.patch(item.id, {
          status: 'done',
          completedAt: new Date().toISOString(),
        });
      if (sessionId === item.id) changeQuery('sessionId', '');
      await award(record);
      show('اكتملت الجلسة وأُضيفت ٢٠ نقطة خبرة.');
    }, 'تعذّر حفظ الإكمال أو النقاط. أعد فتح الصفحة للمحاولة.');
  }

  // نعرض إجراءات مختلفة للجلسة حسب حالتها.
  function sessionRow(item) {
    const draft = drafts.some(({ id }) => id === item.id);
    const options = draft
      ? [['مراجعة وحفظ', () => edit(item)]]
      : [
          ['بدء الجلسة', () => startSession(item), 'primary'],
          ['تعديل', () => edit(item)],
          ['تسجيل الإكمال', () => finish(item)],
        ];
    const course = courses.find(({ id }) => id === item.courseId);
    return (
      <li
        key={item.id}
        className="min-w-0 rounded-lg border border-line bg-inset/55 p-3"
      >
        <h3 dir="auto" className="font-extrabold break-words">
          {titleOf(item)}
        </h3>
        <p className="text-sm text-muted">
          {course?.title.ar} · <bdi>{item.plannedFor}</bdi> ·{' '}
          {item.durationMinutes} دقيقة · {modes[item.mode]}
        </p>
        {item.status === 'done' ? (
          <strong className="text-sm text-emerald-200">مكتملة</strong>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {options.map(([label, onClick, variant]) => (
              <Action
                key={label}
                variant={variant}
                disabled={pending}
                onClick={onClick}
              >
                {label}
              </Action>
            ))}
          </div>
        )}
      </li>
    );
  }

  return (
    <PageContainer
      title="مخطط الدراسة الذكي"
      subtitle="خطّط لمراجعتك وفق الامتحانات والمهام القريبة، وتابع وقت التركيز."
    >
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,.48fr)]">
        <div className="min-w-0 lg:col-start-2 lg:row-start-2">
          <FocusTimer
            timer={timer}
            session={bound}
            pending={pending}
            onFinish={finish}
          />
        </div>
        <div className="space-y-4 lg:col-span-2 lg:col-start-1 lg:row-start-1">
          <section className="rounded-2xl border border-primary/30 bg-linear-to-br from-panel to-inset p-4 sm:p-6">
            <h2 className="mb-4 text-lg font-extrabold">
              <Icon name="tips_and_updates" /> مولّد خطة المذاكرة
            </h2>
            <div className="flex flex-wrap justify-between gap-3">
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="نمط التركيز"
              >
                {modeOptions.map(([id, label]) => (
                  <Action
                    key={id}
                    variant={id === currentMode ? 'primary' : 'secondary'}
                    aria-pressed={id === currentMode}
                    onClick={() => selectMode(id)}
                  >
                    {label}
                  </Action>
                ))}
              </div>
              <Action
                variant="primary"
                icon="bolt"
                onClick={generate}
                disabled={!courses.length || !ready || pending}
              >
                توليد الخطة
              </Action>
            </div>
          </section>
          {failed.length > 0 && (
            <AsyncState
              status="error"
              message="تعذّر تحميل بعض مصادر الخطة."
              onRetry={() => failed.forEach(({ reload }) => void reload())}
            />
          )}
          <UpcomingLinks
            exams={exams.data ?? []}
            lectures={lectures.data ?? []}
            courseId={filter}
          />
          {!editor && <Notice error={feedback?.error}>{feedback?.text}</Notice>}
        </div>

        <section
          id="focus-blocks"
          className="min-w-0 space-y-3 rounded-xl border border-line bg-panel p-4 lg:col-start-1 lg:row-start-2"
        >
          <p className="text-sm text-muted">
            اكتمل {done} من {visible.length} · {todayMinutes} دقيقة اليوم من هدف{' '}
            {(profile?.dailyGoalHours ?? 3.5) * 60} دقيقة
          </p>
          <header className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-lg font-extrabold">جلسات التركيز</h2>
            <Field
              label="المساق"
              options={[['', 'كل المساقات'], ...options]}
              value={filter}
              onChange={(event) => changeQuery('courseId', event.target.value)}
            />
          </header>
          {invalid && (
            <p className={card}>
              التحديد الموجود في الرابط غير متاح.{' '}
              <button
                type="button"
                className="text-accent"
                onClick={() => changeQuery(invalid, '')}
              >
                مسح التحديد
              </button>
            </p>
          )}
          <AsyncState status={sessions.status} onRetry={sessions.reload} />
          {drafts.length > 0 && (
            <h3 className="font-bold">مسودات الخطة المقترحة</h3>
          )}
          <ul className="grid gap-2">
            {[...drafts, ...visible].map(sessionRow)}
          </ul>
          {!visible.length && sessions.data && (
            <p className={card}>
              ولّد جلسة جديدة من مسوّدة الخطة، أو أضف مصدرًا في{' '}
              <Link
                className="text-accent"
                to={pageUrl(PAGE_IDS.PAGE_EXAM_COUNTDOWN)}
              >
                الامتحانات
              </Link>{' '}
              أو{' '}
              <Link
                className="text-accent"
                to={pageUrl(PAGE_IDS.PAGE_SEMESTER_PLANNER, {
                  section: 'board',
                })}
              >
                مهام الفصل
              </Link>
              .
            </p>
          )}
        </section>
      </div>

      {editor && (
        <Dialog
          open
          title={editingDraft ? 'حفظ جلسة مقترحة' : 'تعديل الجلسة'}
          onClose={() => !pending && edit(null)}
        >
          <form className="grid gap-4" onSubmit={save}>
            <SessionFields item={editor} options={options} pending={pending} />
            {feedback?.error && <Notice error>{feedback.text}</Notice>}
            <Action
              type="submit"
              variant="primary"
              className="btn-primary justify-self-start"
              disabled={pending}
            >
              {pending ? 'جارٍ الحفظ…' : 'حفظ الجلسة'}
            </Action>
          </form>
        </Dialog>
      )}
    </PageContainer>
  );
}
