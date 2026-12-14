import { calculateXp } from '../utils/calculations.js';
import {
  setQuestStatus,
  claimDaily,
} from '../components/abdullah/pageActions.js';
import { AsyncState } from '../components/shared/AsyncState.jsx';
import { useResource } from '../hooks/useResource.js';
import { useSave } from '../hooks/useSave.js';
import {
  collectionState,
  QUEST_XP,
} from '../components/abdullah/pageActions.js';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { pageUrl } from '../routes/routes.js';
import {
  toLocalDate,
  toLocalTime,
  addDays,
  weekStart,
  fmtLong,
  fmtDateTime,
  splitCountdown,
} from '../components/abdullah/pageDates.js';
import { Icon } from '../components/shared/Icon.jsx';
import Toast from '../components/abdullah/Toast.jsx';

const DAILY_BONUS_XP = 50;
const XP_PER_LEVEL = 1000;
const levelOf = (xp) => Math.floor(xp / XP_PER_LEVEL) + 1;
const DAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];
const pad = (n) => String(n).padStart(2, '0');

const EMPTY = [];

export default function DashboardPage() {
  const { session } = useAuth();
  const { userId } = session;
  const courseResult = useResource('courses');
  const courses = courseResult.data ?? EMPTY;
  const questsResult = useResource('quests', { filters: { userId } });
  const quests = questsResult.data ?? EMPTY;
  const examsResult = useResource('exams', { filters: { userId } });
  const exams = examsResult.data ?? EMPTY;
  const lecturesResult = useResource('lectures', { filters: { userId } });
  const lectures = lecturesResult.data ?? EMPTY;
  const claimsResult = useResource('claims', { filters: { userId } });
  const claims = claimsResult.data ?? EMPTY;
  const attendanceResult = useResource('attendance', { filters: { userId } });
  const attendance = attendanceResult.data ?? EMPTY;
  const { status, reload } = collectionState(
    courseResult,
    questsResult,
    examsResult,
    lecturesResult,
    claimsResult,
    attendanceResult,
  );
  const courseOf = (id) => courses.find((course) => course.id === id);
  const save = useSave();
  const { data: account } = useResource('accounts', { id: userId });
  const { data: profile } = useResource('profiles', { id: userId });
  const xp = calculateXp({
    baseXp: profile?.baseXp,
    skillDelta: profile?.skillState?.xpDelta,
    claims,
    attendance,
  });
  const today = toLocalDate();
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState('');
  const onSaveError = () => setToast('تعذّر حفظ التغيير. حاول مرة ثانية.');

  // تحديث العد التنازلي كل ثانية مع تنظيف المؤقت
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const nextExam = useMemo(
    () =>
      exams
        .filter((e) => e.status === 'scheduled' && Date.parse(e.startsAt) > now)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0],
    [exams, now],
  );
  const cd = nextExam ? splitCountdown(nextExam.startsAt, now) : null;

  const daily = quests.filter((q) => q.dailyDate === today);
  const dailyDone = daily.length > 0 && daily.every((q) => q.status === 'done');
  const dailyClaimed = claims.some((c) => c.sourceKey === `daily-${today}`);
  const open = quests.filter((q) => q.status !== 'done');
  const hitList = open
    .slice()
    .sort((a, b) => (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999'))
    .slice(0, 4);
  const todayLectures = lectures
    .filter((l) => toLocalDate(l.startsAt) === today)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const doneQuests = quests.filter((q) => q.status === 'done').length;
  const mastery = quests.length
    ? Math.round((doneQuests / quests.length) * 100)
    : 0;
  const streak = (() => {
    let s = 0;
    for (let d = today; s < 30; d = addDays(d, -1)) {
      if (
        claims.some((c) => c.localDate === d) ||
        attendance.some((a) => a.localDate === d)
      )
        s += 1;
      else break;
    }
    return s;
  })();

  function toggleQuest(quest) {
    void save.run(async () => {
      const next = quest.status === 'done' ? 'todo' : 'done';
      await setQuestStatus(userId, quest, next);
      if (next === 'done') setToast('تم إنجاز المهمة');
    }, onSaveError);
  }

  function handleClaim() {
    void save.run(async () => {
      await claimDaily(userId, today);
      setToast('تمت المطالبة بمكافأة اليوم');
    }, onSaveError);
  }

  // XP الأسبوع (الأحد → السبت) من المطالبات والحضور
  const ws = weekStart(today);
  const bars = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(ws, i);
    return {
      d,
      label: DAYS[i],
      xp:
        claims.filter((c) => c.localDate === d).reduce((s, c) => s + c.xp, 0) +
        attendance
          .filter((a) => a.localDate === d)
          .reduce((s, a) => s + a.xp, 0),
    };
  });
  const maxBar = Math.max(50, ...bars.map((b) => b.xp));

  const trophies = [
    {
      id: 'streak',
      icon: 'local_fire_department',
      title: 'سلسلة النشاط',
      sub: `${streak} يوم`,
      on: streak > 0,
    },
    {
      id: 'quests',
      icon: 'task_alt',
      title: 'منجز المهام',
      sub: `${doneQuests} مهمة`,
      on: doneQuests >= 2,
    },
    {
      id: 'attend',
      icon: 'how_to_reg',
      title: 'مواظب',
      sub: `${attendance.length} حضور`,
      on: attendance.length >= 1,
    },
  ];

  return (
    <div className="space-y-5">
      {status !== 'ready' && <AsyncState status={status} onRetry={reload} />}
      <section className="rounded-2xl border border-line bg-panel p-5 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-l from-brand/20 to-panel">
        <div>
          <p className="text-xs font-bold text-accent">{fmtLong(today)}</p>
          <h1 className="font-sans text-2xl font-bold sm:text-3xl">
            أهلاً بعودتك، {account?.displayName?.ar ?? 'طالب النجاح'}! ⚔️
          </h1>
          <p className="mt-1 text-sm text-muted">
            المستوى {levelOf(xp)} · كلية تكنولوجيا المعلومات (بيانات تجريبية)
          </p>
        </div>
        <div className="rounded-2xl border border-line/40 bg-inset p-4 text-center">
          <p className="text-xs text-muted">إجمالي الخبرة</p>
          <p className="font-sans text-2xl font-bold text-primary">
            {xp.toLocaleString('en')}{' '}
            <span className="text-sm text-muted">
              / {(Math.floor(xp / XP_PER_LEVEL) + 1) * XP_PER_LEVEL}
            </span>
          </p>
        </div>
      </section>

      <section
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        aria-label="ملخص"
      >
        {[
          [
            'assignment',
            'مهام نشطة',
            `${open.length}`,
            `${open.filter((q) => q.priority === 'urgent').length} عاجلة`,
            '/planner/semester',
          ],
          [
            'event_upcoming',
            'الامتحان القادم',
            nextExam ? courseOf(nextExam.courseId)?.title.ar : '—',
            cd ? `بعد ${cd.days} يوم ${cd.hours} س` : 'لا امتحانات',
            '/exams/countdown',
          ],
          [
            'school',
            'إنجاز المهام',
            `${mastery}%`,
            `${doneQuests}/${quests.length} مهمة`,
            '/planner/semester',
          ],
          [
            'local_fire_department',
            'سلسلة النشاط',
            `${streak} يوم`,
            'من المطالبات والحضور',
            '/achievements',
          ],
        ].map(([ic, t, v, s, to]) => (
          <Link
            key={t}
            to={to}
            className="rounded-2xl border border-line bg-panel p-5 block !p-4 transition hover:border-primary/60"
          >
            <div className="flex items-start justify-between">
              <p className="text-xs text-muted">{t}</p>
              <Icon
                name={ic}
                className="rounded-lg bg-brand/20 p-1.5 text-primary"
              />
            </div>
            <p className="mt-1 font-sans text-xl font-bold leading-tight">
              {v}
            </p>
            <p className="text-xs text-amber-300">{s}</p>
          </Link>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-5">
          <section
            className="rounded-2xl border border-line bg-panel p-5"
            aria-label="الامتحان القادم"
          >
            {nextExam ? (
              <>
                <p className="text-xs font-bold text-amber-300">
                  محطة كبرى قادمة
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-sans text-xl font-bold">
                      {courseOf(nextExam.courseId)?.code}:{' '}
                      {courseOf(nextExam.courseId)?.title.ar}
                    </h2>
                    <p className="text-sm text-muted">
                      {nextExam.title} · {fmtDateTime(nextExam.startsAt)} ·{' '}
                      {nextExam.room}
                    </p>
                  </div>
                  <div
                    className="flex items-center gap-2 text-center"
                    dir="ltr"
                    aria-label="العد التنازلي"
                  >
                    {[
                      ['days', 'يوم'],
                      ['hours', 'ساعة'],
                      ['minutes', 'دقيقة'],
                      ['seconds', 'ثانية'],
                    ].map(([k, l]) => (
                      <div
                        key={k}
                        className="min-w-[3.2rem] rounded-xl bg-raised px-2 py-2"
                      >
                        <b className="font-sans text-xl">{pad(cd[k])}</b>
                        <span className="block text-[10px] text-muted">
                          {l}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <Link
                  to={pageUrl('PAGE_EXAM_COUNTDOWN', {
                    query: { examId: nextExam.id },
                    section: 'war-room',
                  })}
                  className="btn-primary mt-4"
                >
                  ادخل غرفة التحضير
                  <Icon name="arrow_back" />
                </Link>
              </>
            ) : (
              <p className="text-sm text-muted">
                لا توجد امتحانات قادمة. أضف امتحاناً من صفحة العد التنازلي.
              </p>
            )}
          </section>

          <section
            id="schedule"
            tabIndex={-1}
            className="rounded-2xl border border-line bg-panel p-5"
            aria-label="جدول اليوم"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-sans text-lg font-bold">
                جدول محاضرات اليوم
              </h2>
              <Link
                className="text-xs text-accent hover:underline"
                to={pageUrl('PAGE_WEEKLY_SCHEDULE', { query: { date: today } })}
              >
                الجدول الأسبوعي
              </Link>
            </div>
            {todayLectures.length === 0 ? (
              <p className="text-sm text-muted">لا توجد محاضرات اليوم.</p>
            ) : (
              <ul className="space-y-2">
                {todayLectures.map((l) => {
                  const st =
                    now >= Date.parse(l.endsAt)
                      ? 'منتهية'
                      : now >= Date.parse(l.startsAt)
                        ? 'مباشرة الآن'
                        : 'قادمة';
                  return (
                    <li key={l.id}>
                      <Link
                        to={pageUrl('PAGE_WEEKLY_SCHEDULE', {
                          query: { date: today, lectureId: l.id },
                          section: 'lecture-details',
                        })}
                        className="flex items-center gap-3 rounded-xl bg-raised p-3 hover:bg-raised"
                      >
                        <div className="w-14 text-center font-sans text-sm font-bold">
                          <span className="block">
                            {toLocalTime(l.startsAt)}
                          </span>
                          <span className="block text-xs text-muted">
                            {toLocalTime(l.endsAt)}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <b className="block truncate">{l.title}</b>
                          <span className="text-xs text-muted">
                            {courseOf(l.courseId)?.code} · {l.room}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${st === 'مباشرة الآن' ? 'bg-accent/20 text-accent' : 'bg-raised text-muted'}`}
                        >
                          {st}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section
            className="rounded-2xl border border-line bg-panel p-5"
            aria-label="XP الأسبوعي"
          >
            <h2 className="mb-1 font-sans text-lg font-bold">خبرة الأسبوع</h2>
            <p className="mb-4 text-xs text-muted">
              من المهام والحضور والمكافآت
            </p>
            <div
              className="flex h-44 items-end gap-2"
              role="img"
              aria-label="مخطط XP الأسبوعي"
            >
              {bars.map((b) => (
                <div
                  key={b.d}
                  className="flex flex-1 flex-col items-center justify-end gap-1"
                >
                  <span className="text-[10px] text-muted">{b.xp}</span>
                  <div
                    className={`w-full rounded-t-lg ${b.d === today ? 'bg-accent' : 'bg-brand/60'}`}
                    style={{ height: `${Math.max(4, (b.xp / maxBar) * 100)}%` }}
                  />
                  <span className="text-[10px]">{b.label.slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section
            id="daily-quests"
            tabIndex={-1}
            className="rounded-2xl border border-line bg-panel p-5"
            aria-label="مهام اليوم"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-sans text-lg font-bold">سجل مهام اليوم</h2>
              <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-amber-300/15 text-amber-300">
                +{daily.length * QUEST_XP} XP
              </span>
            </div>
            {daily.length === 0 ? (
              <p className="text-sm text-muted">
                لا توجد مهام يومية. أضف مهمة من مخطط الفصل.
              </p>
            ) : (
              <ul className="space-y-2">
                {daily.map((q) => (
                  <li key={q.id}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-raised p-3">
                      <input
                        type="checkbox"
                        disabled={save.pending}
                        checked={q.status === 'done'}
                        onChange={() => toggleQuest(q)}
                        className="h-4 w-4 accent-brand"
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-sm font-semibold ${q.status === 'done' ? 'line-through opacity-60' : ''}`}
                        >
                          {q.title}
                        </span>
                        <span className="text-xs text-muted">
                          {courseOf(q.courseId)?.code}
                        </span>
                      </span>
                      <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-amber-300/15 text-amber-300">
                        +{QUEST_XP}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="btn-primary mt-3 w-full"
              disabled={save.pending || !dailyDone || dailyClaimed}
              onClick={handleClaim}
            >
              <Icon name="redeem" />
              {dailyClaimed
                ? 'تمت المطالبة اليوم'
                : `مطالبة بمكافأة اليوم (+${DAILY_BONUS_XP})`}
            </button>
            {!dailyDone && !dailyClaimed && daily.length > 0 && (
              <p className="mt-2 text-xs text-muted">
                أكمل كل مهام اليوم لفتح المكافأة.
              </p>
            )}
          </section>

          <section
            className="rounded-2xl border border-line bg-panel p-5"
            aria-label="قائمة التسليمات"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-sans text-lg font-bold">تسليمات الأسبوع</h2>
              <Link
                to="/planner/semester"
                className="text-xs text-accent hover:underline"
              >
                عرض الكل
              </Link>
            </div>
            {hitList.length === 0 ? (
              <p className="text-sm text-muted">لا توجد تسليمات معلّقة 🎉</p>
            ) : (
              <ul className="space-y-2">
                {hitList.map((q) => (
                  <li
                    key={q.id}
                    className="flex items-center justify-between rounded-xl bg-raised p-3 text-sm"
                  >
                    <span>
                      <b className="block">{q.title}</b>
                      <span className="text-xs text-muted">
                        {courseOf(q.courseId)?.code} · {fmtDateTime(q.dueAt)}
                      </span>
                    </span>
                    {q.priority === 'urgent' && (
                      <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-rose-300/20 text-rose-300">
                        عاجل
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            id="trophies"
            tabIndex={-1}
            className="rounded-2xl border border-line bg-panel p-5"
            aria-label="خزانة الجوائز"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-sans text-lg font-bold">خزانة الجوائز</h2>
              <Link
                to="/achievements"
                className="text-xs text-accent hover:underline"
              >
                الإنجازات
              </Link>
            </div>
            <ul className="grid grid-cols-3 gap-2 text-center">
              {trophies.map((t) => (
                <li
                  key={t.id}
                  className={`rounded-xl bg-raised p-3 ${t.on ? '' : 'opacity-40'}`}
                >
                  <Icon
                    name={t.icon}
                    className="text-2xl text-amber-300"
                    filled
                  />
                  <p className="mt-1 text-xs font-bold">{t.title}</p>
                  <p className="text-[10px] text-muted">
                    {t.on ? t.sub : 'مقفلة'}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  );
}
