import { Icon } from '../../components/shared/Icon.jsx';
import { useState } from 'react';
import { ACTION_IDS } from '../../constants/actions.js';
import { Link } from 'react-router';
import { PAGE_IDS, pageUrl } from '../../routes/routes.js';
import sumBy from '../../utils/sumBy.js';

const COURSE_ICONS = {
  done: { icon: 'check_circle', color: 'text-accent' },
  progress: { icon: 'hourglass_top', color: 'text-amber-300' },
  locked: { icon: 'lock', color: 'text-muted' },
};

// اللوحة الجانبية: ملف التخصص المختار
export default function MajorSidePanel({ major, data }) {
  const {
    PLAN_BARS,
    TRACKS,
    CORE_COURSES,
    JOB_TITLES,
    EMPLOYERS,
    MY_COMPLETED_COURSES,
  } = data;
  const [trackId, setTrackId] = useState(TRACKS[0].id);
  const [message, setMessage] = useState('');

  const maxCredits = Math.max(...PLAN_BARS.map((bar) => bar.credits));

  // MAJOR_EXPLORER_MATCH_CREDITS: كم ساعة من ساعاتي المنجزة تُحتسب في هذا التخصص
  function handleMatchCredits() {
    const matched = MY_COMPLETED_COURSES.filter((course) =>
      major.courseCodes.includes(course.code),
    );
    const credits = sumBy(matched, (course) => course.credits);
    if (matched.length === 0)
      setMessage('لا توجد مساقات منجزة تُحتسب في هذا التخصص.');
    else
      setMessage(
        `يُحتسب لك ${credits} ساعة (${matched.length} مساقات) من أصل ${major.hours} ساعة في ${major.shortName}.`,
      );
  }

  return (
    <aside className="min-w-0 space-y-4">
      <div
        id="major-detail"
        className="space-y-5 rounded-2xl border border-line bg-panel p-5"
      >
        {/* العنوان والحالة */}
        <div>
          <div className="mb-2 flex items-start justify-between gap-2">
            <p className="flex items-center gap-1 font-bold text-accent">
              <Icon name="radar" className="text-[1.15rem]" />
              قاصد ملف التخصص المباشر
            </p>
            <span className="shrink-0 rounded-md border border-amber-300/40 px-2 py-1 text-xs text-amber-300">
              الحالة: مسجل رسمياً
            </span>
          </div>
          <h2 className="font-bold">{major.shortName} • الفحص الأكاديمي</h2>
          <p className="text-xs text-muted">
            جامعة النجاح الوطنية • الحرم الجامعي الجديد • {major.department}
          </p>
        </div>

        {/* رسم توزيع الساعات */}
        <div className="rounded-xl bg-inset p-4">
          <div className="mb-4 flex justify-between gap-2 text-xs">
            <span className="font-bold">هيكلية وأعمال الخطة الدراسية</span>
            <span className="text-muted">
              توزيع <b className="font-mono text-foreground">{major.hours}</b>{' '}
              ساعة معتمدة
            </span>
          </div>
          <div className="flex h-32 items-end justify-around gap-2 border-b border-line pb-1">
            {PLAN_BARS.map((bar) => (
              <div
                key={bar.label}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <span className="font-mono text-[10px] text-muted">
                  {bar.credits}Cr
                </span>
                <div
                  className={'w-full max-w-9 rounded-t ' + bar.color}
                  style={{ height: (bar.credits / maxCredits) * 90 + 'px' }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-around gap-2">
            {PLAN_BARS.map((bar) => (
              <span
                key={bar.label}
                className="flex-1 text-center text-[9px] leading-tight text-muted"
              >
                {bar.label}
              </span>
            ))}
          </div>
        </div>

        {/* مسارات التركيز — MAJOR_EXPLORER_SELECT_TRACK */}
        <section>
          <h3 className="mb-2 text-sm text-muted">
            مسارات التركيز المعتمدة رسمياً في جامعة النجاح
          </h3>
          <ul className="space-y-2">
            {TRACKS.map((track) => (
              <li key={track.id}>
                <button
                  data-action-id={ACTION_IDS.MAJOR_EXPLORER_SELECT_TRACK}
                  data-entity-id={track.id}
                  aria-pressed={trackId === track.id}
                  onClick={() => setTrackId(track.id)}
                  className={
                    'flex w-full items-center gap-3 rounded-xl border p-3 text-start ' +
                    (trackId === track.id
                      ? 'border-primary bg-brand/15'
                      : 'border-line bg-raised/60 hover:border-muted')
                  }
                >
                  <Icon
                    name={track.icon}
                    className="text-[1.15rem] text-primary"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">
                      {track.title}
                    </span>
                    <span className="block text-xs text-muted">
                      {track.text}
                    </span>
                  </span>
                  <Icon
                    name={trackId === track.id ? 'check' : 'chevron_left'}
                    className="text-[1.15rem] text-muted"
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* المساقات المحورية */}
        <section>
          <h3 className="mb-2 text-sm text-muted">
            المساقات المحورية والبوابات الإجبارية
          </h3>
          <ul className="flex flex-col items-start gap-2">
            {CORE_COURSES.map((course) => (
              <li
                key={course.code}
                className="flex items-center gap-2 rounded-lg bg-inset px-3 py-1.5 text-sm"
              >
                <Icon
                  name={COURSE_ICONS[course.status].icon}
                  className={'text-sm ' + COURSE_ICONS[course.status].color}
                />
                {course.name}
                <span className="font-mono text-primary">{course.code}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* المسميات الوظيفية */}
        <section>
          <h3 className="mb-2 text-sm text-muted">
            المسميات الوظيفية وأبرز وجهات الخريجين
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-inset p-3">
              <p className="mb-1 text-xs text-muted">المسميات المستهدفة</p>
              {JOB_TITLES.map((job) => (
                <p key={job} className="text-sm font-bold">
                  {job}
                </p>
              ))}
            </div>
            <div className="rounded-xl bg-inset p-3">
              <p className="mb-1 text-xs text-muted">مراكز التوظيف الرئيسية</p>
              {EMPLOYERS.map((place) => (
                <p key={place} className="text-sm font-bold text-accent">
                  {place}
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* الأزرار */}
        <button
          data-action-id={ACTION_IDS.MAJOR_EXPLORER_MATCH_CREDITS}
          data-entity-id={major.id}
          onClick={handleMatchCredits}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-accent to-brand py-3 font-bold text-inset"
        >
          مطابقة ساعاتي المنجزة مع هذا التخصص
          <Icon name="sync_alt" className="text-[1.15rem]" />
        </button>

        {message && (
          <p
            role="status"
            className="rounded-lg bg-accent/10 p-3 text-sm text-accent"
          >
            {message}
          </p>
        )}

        {/* MAJOR_EXPLORER_SIMULATE_SWITCH: ينقل لصفحة المحاكي (صفحة زميل) */}
        <Link
          data-action-id={ACTION_IDS.MAJOR_EXPLORER_SIMULATE_SWITCH}
          data-entity-id={major.id}
          to={pageUrl(PAGE_IDS.PAGE_DECISION_SIMULATOR, {
            query: { mode: 'grades', majorId: major.id },
          })}
          className="flex items-center justify-center gap-2 rounded-xl border border-line bg-inset p-3 text-sm font-bold hover:border-accent"
        >
          <Icon name="alt_route" className="text-[1.15rem] text-amber-300" />
          محاكاة التحويل الأكاديمي
        </Link>
      </div>
    </aside>
  );
}
