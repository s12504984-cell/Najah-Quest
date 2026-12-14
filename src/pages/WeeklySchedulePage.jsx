import { useResource } from '../hooks/useResource.js';
import { AsyncState } from '../components/shared/AsyncState.jsx';
import { useSave } from '../hooks/useSave.js';
import { collectionState } from '../components/abdullah/pageActions.js';
import {
  attendance as attendanceService,
  lectures as lectureService,
} from '../services/resources.js';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import {
  toLocalDate,
  toLocalTime,
  addDays,
  weekDays,
  weekStart,
  fmtDay,
  fmtShort,
  minutesBetween,
  isValidDateString,
  canCheckIn,
  SCHEDULE_START_HOUR as START_H,
  SCHEDULE_END_HOUR as END_H,
} from '../components/abdullah/pageDates.js';
import { pageUrl } from '../routes/routes.js';
import { Icon } from '../components/shared/Icon.jsx';
import { Dialog } from '../components/shared/Dialog.jsx';
import Toast from '../components/abdullah/Toast.jsx';
import LectureForm, { KINDS } from '../components/abdullah/LectureForm.jsx';

const CHECKIN_XP = 25;
const HOUR_PX = 56;
const kindColor = (k) =>
  k === 'lab'
    ? 'border-accent bg-accent/10'
    : k === 'lecture'
      ? 'border-primary bg-primary/10'
      : 'border-amber-300 bg-amber-300/10';
const hoursOf = (iso) => {
  const [h, m] = toLocalTime(iso).split(':').map(Number);
  return h + m / 60;
};

const EMPTY = [];

export default function WeeklySchedulePage() {
  const { session } = useAuth();
  const { userId } = session;
  const courseResult = useResource('courses');
  const courses = courseResult.data ?? EMPTY;
  const lecturesResult = useResource('lectures', { filters: { userId } });
  const lectures = lecturesResult.data ?? EMPTY;
  const attendanceResult = useResource('attendance', { filters: { userId } });
  const attendance = attendanceResult.data ?? EMPTY;
  const { status, reload } = collectionState(
    courseResult,
    lecturesResult,
    attendanceResult,
  );
  const courseOf = (id) => courses.find((course) => course.id === id);
  const save = useSave();
  const [params, setParams] = useSearchParams();
  const today = toLocalDate();

  const dateParam = params.get('date');
  const date = isValidDateString(dateParam) ? dateParam : today;
  const days = weekDays(date);
  const [toast, setToast] = useState('');
  const onSaveError = () => setToast('تعذّر حفظ التغيير. حاول مرة ثانية.');
  const [form, setForm] = useState(null); // null | 'new' | lecture

  const selectedId = params.get('lectureId');
  const selected = lectures.find((l) => l.id === selectedId) || null;

  const update = (patch) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p);
  };
  const goDate = (d) => update({ date: d === today ? '' : d, lectureId: '' });

  const weekLectures = lectures
    .filter((l) => days.includes(toLocalDate(l.startsAt)))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const hasCheckin = (l) =>
    attendance.some(
      (a) => a.lectureId === l.id && a.localDate === toLocalDate(l.startsAt),
    );

  // إحصاءات الأسبوع
  const hours = weekLectures.reduce(
    (s, l) => s + minutesBetween(l.startsAt, l.endsAt) / 60,
    0,
  );
  const labs = weekLectures.filter((l) => l.kind === 'lab').length;
  const past = weekLectures.filter(
    (l) =>
      toLocalDate(l.startsAt) <= today && Date.parse(l.endsAt) <= Date.now(),
  );
  const rate = past.length
    ? Math.round((past.filter(hasCheckin).length / past.length) * 100)
    : null;

  function saveLecture(data) {
    return save.run(async () => {
      if (form === 'new') {
        const created = await lectureService.create({ userId, ...data });
        setToast('تمت إضافة المحاضرة');
        update({ date: toLocalDate(created.startsAt), lectureId: created.id });
      } else {
        await lectureService.patch(form.id, data);
        setToast('تم حفظ التعديلات');
      }
      setForm(null);
    }, onSaveError);
  }
  function deleteLecture(id) {
    return save.run(async () => {
      await lectureService.remove(id); // سجلات الحضور السابقة تبقى كما هي
      setForm(null);
      update({ lectureId: '' });
      setToast('تم حذف المحاضرة');
    }, onSaveError);
  }
  function checkIn(l) {
    return save.run(async () => {
      const localDate = toLocalDate(l.startsAt);
      const now = new Date();
      if (!canCheckIn(l, now)) {
        setToast(
          localDate === toLocalDate(now)
            ? 'تسجيل الحضور متاح عند بداية المحاضرة.'
            : 'تسجيل الحضور متاح في يوم المحاضرة فقط.',
        );
        return;
      }
      const id = `attendance-${session.userId}-${l.id}-${localDate}`;
      const existing = await attendanceService.list({
        userId,
        lectureId: l.id,
        localDate,
      });
      if (hasCheckin(l) || existing.length) {
        setToast('تم تسجيل حضورك مسبقاً');
        return;
      }
      try {
        await attendanceService.create({
          id,
          userId,
          lectureId: l.id,
          localDate,
          checkedInAt: now.toISOString(),
          xp: CHECKIN_XP,
        });
      } catch (error) {
        const [existing] = await attendanceService.list({
          userId,
          lectureId: l.id,
          localDate,
        });
        if (!existing) throw error;
        setToast('تم تسجيل حضورك مسبقاً');
        return;
      }
      setToast(`تم تسجيل الحضور +${CHECKIN_XP} XP`);
    }, onSaveError);
  }

  const activeDay = days.includes(date) ? date : days[0];
  const course = selected ? courseOf(selected.courseId) : null;

  const LectureBlock = ({ l, style }) => (
    <button
      type="button"
      onClick={() => update({ lectureId: l.id })}
      style={style}
      className={`absolute inset-x-1 overflow-hidden rounded-lg border-r-4 p-1.5 text-right text-xs transition hover:brightness-125 ${kindColor(l.kind)} ${selectedId === l.id ? 'ring-2 ring-primary' : ''}`}
    >
      <b className="block text-[10px] text-accent">
        {courseOf(l.courseId)?.code} {l.kind === 'lab' && '· مختبر'}
      </b>
      <span className="block truncate font-semibold">{l.title}</span>
      <span className="block truncate text-muted">{l.room}</span>
      {hasCheckin(l) && (
        <Icon
          name="check_circle"
          className="absolute left-1 top-1 text-accent"
          filled
        />
      )}
    </button>
  );

  return (
    <div className="space-y-5">
      {status !== 'ready' && <AsyncState status={status} onRetry={reload} />}
      {status === 'ready' && selectedId && !selected && (
        <p role="status">المحاضرة المطلوبة غير موجودة.</p>
      )}
      <section className="rounded-2xl border border-line bg-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-accent">الجدول الأسبوعي</p>
          <h1 className="font-sans text-2xl font-bold">
            الجدول الأكاديمي الأسبوعي
          </h1>
          <p className="text-sm text-muted">
            أسبوع {fmtShort(days[0])} – {fmtShort(days[4])} · الأحد إلى الخميس
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-line">
            <button
              type="button"
              aria-label="الأسبوع السابق"
              className="p-2 hover:bg-raised"
              onClick={() => goDate(addDays(weekStart(date), -7))}
            >
              <Icon name="chevron_right" />
            </button>
            <span className="px-2 text-sm font-semibold">
              {fmtShort(days[0])}
            </span>
            <button
              type="button"
              aria-label="الأسبوع التالي"
              className="p-2 hover:bg-raised"
              onClick={() => goDate(addDays(weekStart(date), 7))}
            >
              <Icon name="chevron_left" />
            </button>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => goDate(today)}
          >
            <Icon name="my_location" />
            اليوم
          </button>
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
            إضافة محاضرة/مختبر
          </button>
        </div>
      </section>

      <section
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        aria-label="إحصاءات الأسبوع"
      >
        {[
          ['school', 'ساعات الأسبوع', `${hours.toFixed(1)} ساعة`],
          ['biotech', 'جلسات المختبر', `${labs}`],
          [
            'bolt',
            'XP المتاح للحضور',
            `+${weekLectures.filter((l) => !hasCheckin(l)).length * CHECKIN_XP} XP`,
          ],
          ['verified', 'نسبة الحضور', rate === null ? '—' : `${rate}%`],
        ].map(([i, t, v]) => (
          <div
            key={t}
            className="rounded-2xl border border-line bg-panel p-5 flex items-center gap-3 !p-4"
          >
            <Icon
              name={i}
              className="rounded-xl bg-brand/20 p-2 text-primary"
            />
            <div>
              <p className="text-xs text-muted">{t}</p>
              <p className="font-sans text-lg font-bold">{v}</p>
            </div>
          </div>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <section
          className="rounded-2xl border border-line bg-panel p-5 !p-3"
          aria-label="التقويم الأسبوعي"
        >
          {/* عرض الجوال: اختيار يوم وقائمة */}
          <div className="md:hidden">
            <div className="mb-3 flex gap-1 overflow-x-auto">
              {days.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => goDate(d)}
                  className={`min-w-[4.2rem] rounded-xl border px-2 py-1.5 text-center text-xs ${d === activeDay ? 'border-primary bg-brand/25' : 'border-line'} ${d === today ? 'text-accent' : ''}`}
                >
                  <b className="block">{fmtDay(d)}</b>
                  {fmtShort(d)}
                </button>
              ))}
            </div>
            {weekLectures.filter((l) => toLocalDate(l.startsAt) === activeDay)
              .length === 0 && (
              <p className="p-4 text-center text-sm text-muted">
                لا توجد محاضرات في هذا اليوم
              </p>
            )}
            <ul className="space-y-2">
              {weekLectures
                .filter((l) => toLocalDate(l.startsAt) === activeDay)
                .map((l) => (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => update({ lectureId: l.id })}
                      className={`w-full rounded-xl border-r-4 p-3 text-right ${kindColor(l.kind)} ${selectedId === l.id ? 'ring-2 ring-primary' : ''}`}
                    >
                      <span className="text-xs text-accent">
                        {courseOf(l.courseId)?.code} · {toLocalTime(l.startsAt)}
                        –{toLocalTime(l.endsAt)}
                      </span>
                      <b className="block">{l.title}</b>
                      <span className="text-xs text-muted">{l.room}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>

          {/* عرض سطح المكتب: شبكة الأيام */}
          <div className="hidden overflow-x-auto md:block">
            <div
              className="grid min-w-[640px]"
              style={{ gridTemplateColumns: '3rem repeat(5, minmax(0, 1fr))' }}
            >
              <div />
              {days.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => update({ date: d === today ? '' : d })}
                  className={`m-1 rounded-xl border p-2 text-center ${d === today ? 'border-accent bg-accent/10' : 'border-line'}`}
                >
                  <b className="block text-xs">{fmtDay(d)}</b>
                  <span className="text-lg font-bold">{fmtShort(d)}</span>
                </button>
              ))}
              <div
                className="relative"
                style={{ height: (END_H - START_H) * HOUR_PX }}
              >
                {Array.from({ length: END_H - START_H + 1 }, (_, i) => (
                  <span
                    key={i}
                    className="absolute -translate-y-1/2 text-[10px] text-muted"
                    style={{ top: i * HOUR_PX }}
                  >
                    {String(START_H + i).padStart(2, '0')}:00
                  </span>
                ))}
              </div>
              {days.map((d) => (
                <div
                  key={d}
                  className={`relative border-r border-line/30 ${d === today ? 'bg-accent/5' : ''}`}
                  style={{ height: (END_H - START_H) * HOUR_PX }}
                >
                  {Array.from({ length: END_H - START_H }, (_, i) => (
                    <div
                      key={i}
                      className="absolute inset-x-0 border-t border-line/20"
                      style={{ top: i * HOUR_PX }}
                    />
                  ))}
                  {weekLectures
                    .filter((l) => toLocalDate(l.startsAt) === d)
                    .map((l) => {
                      const top = Math.max(
                        0,
                        (hoursOf(l.startsAt) - START_H) * HOUR_PX,
                      );
                      const height = Math.max(
                        32,
                        (hoursOf(l.endsAt) - hoursOf(l.startsAt)) * HOUR_PX - 2,
                      );
                      return (
                        <LectureBlock
                          key={l.id}
                          l={l}
                          style={{ top, height }}
                        />
                      );
                    })}
                </div>
              ))}
            </div>
          </div>
          {weekLectures.length === 0 && (
            <p className="p-6 text-center text-sm text-muted">
              لا توجد محاضرات هذا الأسبوع. أضف محاضرة للبدء.
            </p>
          )}
        </section>

        <aside
          id="lecture-details"
          tabIndex={-1}
          className="rounded-2xl border border-line bg-panel p-5 h-fit"
          aria-label="تفاصيل المحاضرة"
        >
          {!selected ? (
            <p className="py-8 text-center text-sm text-muted">
              اختر محاضرة من الجدول لعرض تفاصيلها.
            </p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-accent">
                    {course?.code}
                  </p>
                  <h2 className="font-sans text-xl font-bold">
                    {selected.title}
                  </h2>
                </div>
                <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-primary/15 text-primary">
                  {KINDS[selected.kind]}
                </span>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-muted">
                <li className="flex items-center gap-2">
                  <Icon name="schedule" />
                  {fmtDay(toLocalDate(selected.startsAt))}{' '}
                  {fmtShort(toLocalDate(selected.startsAt))} ·{' '}
                  {toLocalTime(selected.startsAt)} –{' '}
                  {toLocalTime(selected.endsAt)}
                </li>
                <li className="flex items-center gap-2">
                  <Icon name="location_on" />
                  {selected.room}
                </li>
                <li className="flex items-center gap-2">
                  <Icon name="menu_book" />
                  {course?.title.ar}
                </li>
              </ul>
              <div className="mt-4 rounded-xl border border-line/40 bg-inset p-3 text-sm">
                <p className="text-xs font-bold text-muted">مكافأة الحضور</p>
                <p className="font-bold text-amber-300">+{CHECKIN_XP} XP</p>
                {hasCheckin(selected) && (
                  <p className="mt-1 text-xs text-accent">✓ تم تسجيل حضورك</p>
                )}
              </div>
              <button
                type="button"
                className="btn-primary mt-4 w-full"
                disabled={save.pending || hasCheckin(selected)}
                onClick={() => checkIn(selected)}
              >
                <Icon name="how_to_reg" />
                {hasCheckin(selected)
                  ? 'تم تسجيل الحضور'
                  : `تسجيل الحضور (+${CHECKIN_XP} XP)`}
              </button>
              <button
                type="button"
                className="btn-secondary mt-2 w-full"
                onClick={() => {
                  save.clear();
                  setForm(selected);
                }}
              >
                <Icon name="edit" />
                تعديل المحاضرة
              </button>
              <Link
                className="btn-secondary mt-2 w-full"
                to={pageUrl('PAGE_RESOURCES_HUB', {
                  query: { courseId: selected.courseId },
                })}
              >
                <Icon name="folder_open" />
                مواد المساق في بنك الموارد
              </Link>
            </>
          )}
        </aside>
      </div>

      {form && (
        <Dialog
          open
          title={form === 'new' ? 'إضافة محاضرة' : 'تعديل المحاضرة'}
          onClose={() => {
            if (!save.pending) setForm(null);
          }}
        >
          {save.error && <p role="alert">تعذّر حفظ التغيير. حاول مرة ثانية.</p>}
          <LectureForm
            courses={courses}
            pending={save.pending}
            initial={form === 'new' ? null : form}
            defaultDate={activeDay}
            lectures={lectures}
            onSave={saveLecture}
            onDelete={deleteLecture}
            onCancel={() => setForm(null)}
          />
        </Dialog>
      )}
      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  );
}
