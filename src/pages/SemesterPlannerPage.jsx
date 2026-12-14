import { useResource } from '../hooks/useResource.js';
import { TERMS } from '../constants/domain.js';
import { setQuestStatus } from '../components/abdullah/pageActions.js';
import { AsyncState } from '../components/shared/AsyncState.jsx';
import { useSave } from '../hooks/useSave.js';
import {
  collectionState,
  QUEST_XP,
} from '../components/abdullah/pageActions.js';
import {
  enrollments as enrollmentService,
  quests as questService,
} from '../services/resources.js';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import {
  toLocalDate,
  addDays,
  fmtDateTime,
  fmtShort,
} from '../components/abdullah/pageDates.js';
import { Icon } from '../components/shared/Icon.jsx';
import { Dialog } from '../components/shared/Dialog.jsx';
import Toast from '../components/abdullah/Toast.jsx';
import QuestForm, {
  STATUS,
  PRIORITY,
} from '../components/abdullah/QuestForm.jsx';
import MiniCalendar from '../components/abdullah/MiniCalendar.jsx';

const prioClass = {
  urgent: 'bg-rose-300/20 text-rose-300',
  normal: 'bg-primary/15 text-primary',
  low: 'bg-muted/20 text-muted',
};
const COL_STYLE = {
  todo: 'border-muted',
  doing: 'border-accent',
  done: 'border-amber-300',
};
const ORDER = ['todo', 'doing', 'done'];
const TYPE_LABEL = {
  all: 'الكل',
  major: 'تخصص',
  faculty: 'كلية',
  elective: 'اختياري',
};
const ENR_LABEL = {
  planned: 'مخطط',
  active: 'مسجّل',
  completed: 'مكتمل',
  withdrawn: 'منسحب',
};

const EMPTY = [];

export default function SemesterPlannerPage() {
  const { session } = useAuth();
  const { userId } = session;
  const [params, setParams] = useSearchParams();
  const today = toLocalDate();
  const scenarioId = params.get('scenarioId');
  const scenariosResult = useResource('scenarios', {
    filters: { userId },
    enabled: Boolean(scenarioId),
  });
  const scenario = scenariosResult.data?.find(
    (entry) => entry.id === scenarioId && entry.mode === 'grades',
  );
  const term =
    TERMS.find((entry) => entry.id === params.get('termId')) ??
    TERMS.find((entry) => entry.id === scenario?.termId) ??
    TERMS.find((entry) => entry.startsOn <= today && today <= entry.endsOn) ??
    TERMS.find((entry) => today < entry.startsOn) ??
    TERMS.at(-1);
  const termId = term.id;
  const waitingForScenario = Boolean(
    scenarioId && !params.get('termId') && scenariosResult.status === 'loading',
  );
  const courseResult = useResource('courses');
  const courses = courseResult.data ?? EMPTY;
  const questsResult = useResource('quests', {
    filters: { userId, termId },
    enabled: !waitingForScenario,
  });
  const quests = questsResult.data ?? EMPTY;
  const enrollmentsResult = useResource('enrollments', {
    filters: { userId, termId },
    enabled: !waitingForScenario,
  });
  const enrollments = enrollmentsResult.data ?? EMPTY;
  const { status, reload } = collectionState(
    courseResult,
    questsResult,
    enrollmentsResult,
    scenariosResult,
  );
  const courseOf = (id) => courses.find((course) => course.id === id);
  const save = useSave();

  const [priority, setPriority] = useState('all');
  const [pickedDate, setPickedDate] = useState(null);
  const [form, setForm] = useState(null); // 'new' | quest
  const [radarOpen, setRadarOpen] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');
  const [addCourseId, setAddCourseId] = useState('');
  const [toast, setToast] = useState('');
  const onSaveError = () => setToast('تعذّر حفظ التغيير. حاول مرة ثانية.');

  const courseFilter = courses.some((c) => c.id === params.get('courseId'))
    ? params.get('courseId')
    : 'all';
  const statusFilter = ORDER.includes(params.get('status'))
    ? params.get('status')
    : 'all';
  const setParam = (k, v) => {
    const p = new URLSearchParams(params);
    if (!v || v === 'all') p.delete(k);
    else p.set(k, v);
    setParams(p, { replace: true });
  };

  const projectedGpa = scenario?.result?.projectedGpa;

  function changeTerm(nextTermId) {
    const next = new URLSearchParams(params);
    next.set('termId', nextTermId);
    next.delete('scenarioId');
    setForm(null);
    setPickedDate(null);
    setAddCourseId('');
    setParams(next);
  }

  const filtered = useMemo(
    () =>
      quests
        .filter(
          (q) =>
            (courseFilter === 'all' || q.courseId === courseFilter) &&
            (priority === 'all' || q.priority === priority) &&
            (statusFilter === 'all' || q.status === statusFilter) &&
            (!pickedDate || toLocalDate(q.dueAt) === pickedDate),
        )
        .sort((a, b) => (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999')),
    [quests, courseFilter, priority, statusFilter, pickedDate],
  );

  const dueDates = useMemo(
    () =>
      new Set(
        quests
          .filter((q) => q.status !== 'done')
          .map((q) => toLocalDate(q.dueAt)),
      ),
    [quests],
  );
  const active = quests.filter((q) => q.status !== 'done').length;
  const doneCount = quests.filter((q) => q.status === 'done').length;
  const radar = quests
    .filter(
      (q) =>
        q.status !== 'done' &&
        toLocalDate(q.dueAt) >= today &&
        toLocalDate(q.dueAt) <= addDays(today, 7),
    )
    .sort((a, b) => (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999'));

  function changeStatus(q, status) {
    return save.run(async () => {
      await setQuestStatus(userId, q, status);
      setToast('تم تحديث الحالة');
    }, onSaveError);
  }
  function saveQuest(data) {
    return save.run(async () => {
      if (form === 'new') {
        await questService.create({
          userId,
          termId,
          completedAt: null,
          ...data,
          status: 'todo',
        });
        setToast('تمت إضافة المهمة');
      } else {
        const { status, ...rest } = data;
        await questService.patch(form.id, rest);
        if (status !== form.status || status === 'done')
          await setQuestStatus(userId, form, status);
        setToast('تم حفظ المهمة');
      }
      setForm(null);
    }, onSaveError);
  }
  function deleteQuest(id) {
    return save.run(async () => {
      await questService.remove(id);
      setForm(null);
      setToast('تم حذف المهمة');
    }, onSaveError);
  }

  // الخطة الأكاديمية
  const plan = enrollments.filter(
    (e) =>
      e.termId === termId &&
      (typeFilter === 'all' || courseOf(e.courseId)?.category === typeFilter),
  );
  const planCredits = enrollments
    .filter((e) => e.termId === termId && e.state !== 'withdrawn')
    .reduce((s, e) => s + (courseOf(e.courseId)?.credits || 0), 0);
  const available = courses.filter(
    (c) => !enrollments.some((e) => e.termId === termId && e.courseId === c.id),
  );
  function addCourse() {
    return save.run(async () => {
      const cid = available.some((course) => course.id === addCourseId)
        ? addCourseId
        : available[0]?.id;
      if (!cid) return;
      const id = `enrollment-${userId}-${termId}-${cid}`;
      if (
        enrollments.some(
          (entry) => entry.termId === termId && entry.courseId === cid,
        )
      ) {
        setToast('المساق مضاف مسبقاً');
        return;
      }
      await enrollmentService.create({ id, userId, courseId: cid, termId });
      setAddCourseId('');
      setToast('تمت إضافة المساق إلى الخطة');
    }, onSaveError);
  }

  const QuestCard = ({ q }) => {
    const c = courseOf(q.courseId);
    const i = ORDER.indexOf(q.status);
    return (
      <article
        className={`rounded-xl border-r-4 bg-raised p-3 ${COL_STYLE[q.status]} ${q.status === 'done' ? 'opacity-80' : ''}`}
      >
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-accent/15 text-accent">
            {c?.code}
          </span>
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${prioClass[q.priority]}`}
          >
            {PRIORITY[q.priority]}
          </span>
        </div>
        <h3
          className={`font-sans text-sm font-bold ${q.status === 'done' ? 'line-through' : ''}`}
        >
          {q.title}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-xs text-muted">
          <Icon name="event" className="!text-sm" />
          {fmtDateTime(q.dueAt)}
          <span className="mr-auto text-amber-300">+{QUEST_XP} XP</span>
        </p>
        <div className="mt-2 flex items-center gap-1">
          <button
            type="button"
            className="rounded p-1 hover:bg-raised disabled:opacity-30"
            disabled={save.pending || i <= 0}
            aria-label="نقل للحالة السابقة"
            onClick={() => changeStatus(q, ORDER[i - 1])}
          >
            <Icon name="arrow_forward" />
          </button>
          <button
            type="button"
            className="rounded p-1 hover:bg-raised disabled:opacity-30"
            disabled={save.pending || i < 0 || i === 2}
            aria-label="نقل للحالة التالية"
            onClick={() => changeStatus(q, ORDER[i + 1])}
          >
            <Icon name="arrow_back" />
          </button>
          <button
            type="button"
            className="btn-secondary mr-auto !px-2 !py-1 text-xs"
            onClick={() => {
              save.clear();
              setForm(q);
            }}
          >
            <Icon name="edit" className="!text-sm" />
            تفاصيل / تعديل
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-5">
      {status !== 'ready' && <AsyncState status={status} onRetry={reload} />}
      <section className="rounded-2xl border border-line bg-panel p-5">
        <p className="text-xs font-bold text-accent">مخطط الفصل الدراسي</p>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-sans text-2xl font-bold">
              لوحة مهام الفصل التجريبي
            </h1>
            <p className="text-sm text-muted">
              نظّم واجباتك ومهامك حسب الحالة، وتابع خطتك الأكاديمية.
            </p>
          </div>
          <button
            type="button"
            className="btn-primary"
            disabled={status !== 'ready' || !courses.length}
            onClick={() => {
              save.clear();
              setForm('new');
            }}
          >
            <Icon name="add_circle" />
            مهمة جديدة
          </button>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="planner-term"
              className="mb-1 block text-xs text-muted"
            >
              الفصل الدراسي
            </label>
            <select
              id="planner-term"
              className="field-control"
              value={termId}
              disabled={save.pending}
              onChange={(event) => changeTerm(event.target.value)}
            >
              {TERMS.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label.ar}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-course" className="mb-1 block text-xs text-muted">
              المساق
            </label>
            <select
              id="f-course"
              className="field-control"
              value={courseFilter}
              onChange={(e) => setParam('courseId', e.target.value)}
            >
              <option value="all">كل المساقات</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-prio" className="mb-1 block text-xs text-muted">
              الأولوية
            </label>
            <select
              id="f-prio"
              className="field-control"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="all">الكل</option>
              {Object.entries(PRIORITY).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-status" className="mb-1 block text-xs text-muted">
              الحالة
            </label>
            <select
              id="f-status"
              className="field-control"
              value={statusFilter}
              onChange={(e) => setParam('status', e.target.value)}
            >
              <option value="all">الكل</option>
              {Object.entries(STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-raised">
            {active} مهمة نشطة
          </span>
          <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-raised">
            {doneCount} مكتملة
          </span>
          {pickedDate && (
            <button
              type="button"
              className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-primary/20 text-primary"
              onClick={() => setPickedDate(null)}
            >
              تاريخ: {fmtShort(pickedDate)} ✕
            </button>
          )}
        </div>
      </section>

      {scenarioId && (
        <section
          className="rounded-2xl border border-line bg-panel p-5 border-accent/40"
          aria-label="معاينة سيناريو"
        >
          {scenario ? (
            <>
              <h2 className="font-sans font-bold">
                معاينة سيناريو محفوظ (قراءة فقط)
              </h2>
              <p className="text-sm text-muted">
                المعدل المتوقع:{' '}
                {Number.isFinite(projectedGpa) ? projectedGpa.toFixed(2) : '—'}{' '}
                · الساعات: {scenario.result?.earnedCredits ?? '—'}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2 text-xs">
                {scenario.marks?.map((m) => (
                  <li
                    key={m.courseId}
                    className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-raised"
                  >
                    {courseOf(m.courseId)?.code}: {m.grade}
                  </li>
                ))}
              </ul>
            </>
          ) : scenariosResult.status === 'ready' ||
            scenariosResult.status === 'empty' ? (
            <p className="text-sm text-muted">
              السيناريو المطلوب غير موجود؛ تم عرض الخطة العادية.
            </p>
          ) : null}
        </section>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
        <section id="board" tabIndex={-1} aria-label="لوحة المهام">
          {filtered.length === 0 && (
            <div className="rounded-2xl border border-line bg-panel p-5 text-center text-sm text-muted">
              لا توجد مهام مطابقة للمرشحات الحالية.
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-3">
            {ORDER.map((s) => {
              const col = filtered.filter((q) => q.status === s);
              return (
                <div
                  key={s}
                  className="rounded-2xl border border-line/40 bg-inset p-3"
                >
                  <h2 className="mb-3 flex items-center justify-between font-sans text-sm font-bold">
                    {STATUS[s]}
                    <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-raised">
                      {col.length}
                    </span>
                  </h2>
                  <div className="space-y-3">
                    {col.map((q) => (
                      <QuestCard key={q.id} q={q} />
                    ))}
                    {col.length === 0 && (
                      <p className="py-4 text-center text-xs text-muted">
                        فارغ
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-line bg-panel p-5">
            <MiniCalendar
              dueDates={dueDates}
              selected={pickedDate}
              onSelect={setPickedDate}
            />
          </section>
          <section
            id="radar"
            tabIndex={-1}
            className="rounded-2xl border border-line bg-panel p-5"
          >
            <button
              type="button"
              aria-expanded={radarOpen}
              onClick={() => setRadarOpen((o) => !o)}
              className="flex w-full items-center justify-between font-sans font-bold"
            >
              رادار الاستحقاق (7 أيام)
              <Icon name={radarOpen ? 'expand_less' : 'expand_more'} />
            </button>
            {radarOpen &&
              (radar.length === 0 ? (
                <p className="mt-3 text-sm text-muted">
                  لا مهام قادمة هذا الأسبوع.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {radar.map((q) => (
                    <li key={q.id}>
                      <button
                        type="button"
                        onClick={() => {
                          save.clear();
                          setForm(q);
                        }}
                        className="flex w-full items-center justify-between rounded-lg bg-raised p-2 text-right text-sm hover:bg-raised"
                      >
                        <span>
                          <b className="block">{q.title}</b>
                          <span className="text-xs text-muted">
                            {courseOf(q.courseId)?.code} ·{' '}
                            {fmtDateTime(q.dueAt)}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ))}
          </section>
        </aside>
      </div>

      <section
        id="academic-plan"
        tabIndex={-1}
        className="rounded-2xl border border-line bg-panel p-5"
        aria-label="الخطة الأكاديمية"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-sans text-xl font-bold">
              الخطة الأكاديمية للفصل
            </h2>
            <p className="text-sm text-muted">
              إجمالي الساعات المخططة: {planCredits}
            </p>
          </div>
          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label="نوع المساق"
          >
            {Object.entries(TYPE_LABEL).map(([k, v]) => (
              <button
                key={k}
                type="button"
                aria-pressed={typeFilter === k}
                onClick={() => setTypeFilter(k)}
                className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${typeFilter === k ? 'bg-brand text-on-primary' : 'bg-raised'}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        {plan.length === 0 ? (
          <p className="text-sm text-muted">لا توجد مساقات مطابقة.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {plan.map((e) => {
              const c = courseOf(e.courseId);
              return (
                <li
                  key={e.id}
                  className="rounded-xl border border-line/40 bg-raised p-3"
                >
                  <div className="flex items-center justify-between">
                    <b>{c?.code}</b>
                    <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-raised">
                      {ENR_LABEL[e.state]}
                    </span>
                  </div>
                  <p className="text-sm">{c?.title.ar}</p>
                  <p className="text-xs text-muted">
                    {c?.credits} ساعات · {TYPE_LABEL[c?.category]}
                  </p>
                  {(e.state === 'planned' || e.state === 'active') && (
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        className="btn-secondary !px-2 !py-1 text-xs"
                        disabled={save.pending}
                        onClick={() =>
                          save.run(
                            () =>
                              enrollmentService.patch(e.id, {
                                state:
                                  e.state === 'planned' ? 'active' : 'planned',
                              }),
                            onSaveError,
                          )
                        }
                      >
                        {e.state === 'planned' ? 'تسجيل' : 'إعادة للتخطيط'}
                      </button>
                      {e.state === 'planned' && (
                        <button
                          type="button"
                          className="btn-danger !px-2 !py-1 text-xs"
                          disabled={save.pending}
                          onClick={() =>
                            save.run(async () => {
                              await enrollmentService.remove(e.id);
                              setToast('تمت إزالة المساق من الخطة');
                            }, onSaveError)
                          }
                        >
                          إزالة
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {available.length > 0 && (
          <div className="mt-4 flex flex-wrap items-end gap-2">
            <div>
              <label
                htmlFor="add-course"
                className="mb-1 block text-xs text-muted"
              >
                إضافة مساق للخطة
              </label>
              <select
                id="add-course"
                className="field-control"
                value={
                  available.some((course) => course.id === addCourseId)
                    ? addCourseId
                    : available[0].id
                }
                onChange={(e) => setAddCourseId(e.target.value)}
              >
                {available.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title.ar}
                  </option>
                ))}
              </select>
            </div>
            <button type="button" className="btn-primary" onClick={addCourse}>
              إضافة
            </button>
          </div>
        )}
      </section>

      {form && (
        <Dialog
          open
          title={form === 'new' ? 'مهمة أكاديمية جديدة' : 'تفاصيل المهمة'}
          onClose={() => {
            if (!save.pending) setForm(null);
          }}
        >
          {save.error && <p role="alert">تعذّر حفظ التغيير. حاول مرة ثانية.</p>}
          <QuestForm
            courses={courses}
            pending={save.pending}
            initial={form === 'new' ? null : form}
            defaultCourse={courseFilter !== 'all' ? courseFilter : undefined}
            onSave={saveQuest}
            onDelete={deleteQuest}
            onCancel={() => setForm(null)}
          />
        </Dialog>
      )}
      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  );
}
