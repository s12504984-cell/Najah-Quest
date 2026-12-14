import { useState } from 'react';
import { Link } from 'react-router';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { PAGE_IDS, pageUrl } from '../../routes/routes.js';
import { profiles } from '../../services/resources.js';
import { calculateXp } from '../../utils/calculations.js';

const panel = 'rounded-2xl border border-white/5 bg-[#171b27] p-5';
const field =
  'mt-2 block w-full rounded-lg border border-slate-600 bg-[#202434] px-3 py-2';
const button = 'rounded-lg bg-slate-700 px-4 py-2 text-sm disabled:opacity-60';
const years = [1, 2, 3, 4, 5];
const roles = [
  ['cyber-adept', 'أديب سايبراني', 'الأمن السيبراني والشبكات'],
  ['algorithm-mage', 'ساحر الخوارزميات', 'حل المسائل وتحليل الخوارزميات'],
  ['full-stack-knight', 'فارس التطوير المتكامل', 'تطوير تطبيقات الويب'],
  ['ai-engineer', 'مهندس الذكاء الاصطناعي', 'تعلم الآلة وتحليل البيانات'],
];
const avatars = [
  ['avatar-default', '◈', 'أديب سايبراني'],
  ['avatar-network', '⌁', 'عدّاء الشبكات'],
  ['avatar-systems', '⬡', 'متحكم النظم'],
  ['avatar-quantum', '✦', 'نيو كوانتم'],
];
const topics = [
  'هياكل البيانات والخوارزميات',
  'الدفاع السيبراني والتحقيق الرقمي',
  'الأنظمة السحابية',
  'تعلم الآلة',
  'البرمجة التنافسية',
  'تصميم تجربة المستخدم',
];

// StudentProfilePage — كومبوننت الملف الشخصي. يحمّل بيانات حساب الجلسة والتخصصات، ثم يحسب نقاط الخبرة ويمررها لنموذج الملف.
export default function StudentProfilePage() {
  // معرّف الجلسة هو اللي بحدد أي حساب وأي ملف بنجيب.
  const { session } = useAuth();
  const id = session.userId;
  const account = useResource('accounts', { id });
  const profile = useResource('profiles', { id });
  const majors = useResource('majors');
  const claims = useResource('claims', { filters: { userId: id } });
  const attendance = useResource('attendance', { filters: { userId: id } });
  const unavailable = [account, profile, majors].find(
    (resource) => !resource.data || resource.status === 'error',
  );

  if (unavailable) {
    return (
      <AsyncState status={unavailable.status} onRetry={unavailable.reload} />
    );
  }

  const xp =
    claims.data && attendance.data
      ? calculateXp({
          baseXp: profile.data.baseXp,
          skillDelta: profile.data.skillState?.xpDelta,
          claims: claims.data,
          attendance: attendance.data,
        })
      : null;

  return (
    <ProfileForm
      key={id}
      account={account.data}
      profile={profile.data}
      majors={majors.data}
      xp={xp}
    />
  );
}

// ProfileForm — كومبوننت العرض والتعديل داخل الملف الشخصي. يمسك مسودة الحقول ويتحكم بمعاينة البطاقة والحفظ.
function ProfileForm({ account, profile, majors, xp }) {
  // القيم من الـAPI، ونسخة التعديل بتظهر في البطاقة قبل الحفظ.
  const saved = {
    displayNameOverride: profile.displayNameOverride || account.displayName.ar,
    majorId: profile.majorId,
    year: profile.year,
    archetype: profile.archetype,
    avatarId: profile.avatarId,
    interests: profile.interests ?? [],
    dailyGoalHours: profile.dailyGoalHours ?? 3.5,
    leaderboardVisible: Boolean(profile.leaderboardVisible),
  };
  const [draft, setDraft] = useState(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const editing = draft !== null;
  const values = draft ?? saved;
  const major = majors.find((item) => item.id === values.majorId);
  const avatar = avatars.find(([id]) => id === values.avatarId);
  const role = roles.find(([id]) => id === values.archetype);

  // update — تحدّث حقلًا واحدًا في مسودة التعديل وتمسح رسالة الخطأ السابقة.
  function update(fieldName, value) {
    setDraft((current) => ({ ...current, [fieldName]: value }));
    setError('');
  }

  // toggleInterest — تضيف الاهتمام المختار للمسودة أو تشيله إذا كان مختار من قبل.
  function toggleInterest(topic) {
    const interests = values.interests.includes(topic)
      ? values.interests.filter((item) => item !== topic)
      : [...values.interests, topic];
    update('interests', interests);
  }

  // handleSave — تعمل عند إرسال النموذج. تتحقق من الاسم وتحفظ التعديلات عبر واجهة البيانات وتعرض النتيجة.
  async function handleSave(event) {
    event.preventDefault();
    if (!draft || pending) return;
    const name = draft.displayNameOverride.trim();
    if (!name) {
      setError('اكتب اسم العرض قبل الحفظ.');
      return;
    }
    setPending(true);
    setError('');
    // PATCH بيحفظ الإعدادات لنفس الحساب. useResource بيعيد القراءة بعد نجاح الطلب.
    const changes = { ...draft };
    if (name !== saved.displayNameOverride) changes.displayNameOverride = name;
    else delete changes.displayNameOverride;
    try {
      await profiles.patch(account.id, changes);
      setDraft(null);
      setMessage('تم حفظ التعديلات.');
    } catch {
      setError('تعذّر حفظ التعديلات. جرّب مرة ثانية.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#10131d] px-4 py-8 text-slate-100 sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <header className="mb-6">
          <p className="text-xs font-bold text-cyan-300">
            الملف الأكاديمي التجريبي
          </p>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-4xl">
            ملف الطالب // بطاقة البطل الأكاديمي
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            عدّل بيانات العرض وخصص بطاقتك وأهدافك الدراسية.
          </p>
        </header>

        <form
          onSubmit={handleSave}
          className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]"
        >
          {/* بيانات الحساب وإعداداته القابلة للتعديل. */}
          <div className="space-y-5">
            <fieldset
              id="settings"
              className="space-y-5"
              disabled={!editing || pending}
            >
              <section className={panel}>
                <h2 className="text-lg font-extrabold">
                  بيانات الطالب الجامعية
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm">
                    اسم العرض
                    <input
                      className={field}
                      value={values.displayNameOverride}
                      maxLength={80}
                      required
                      onChange={(event) =>
                        update('displayNameOverride', event.target.value)
                      }
                    />
                  </label>
                  <label className="text-sm">
                    الرقم الجامعي التجريبي
                    <input
                      dir="ltr"
                      className={field}
                      value={
                        profile.studentNumberAlias ||
                        account.displayStudentNumber ||
                        ''
                      }
                      readOnly
                    />
                  </label>
                  <label className="text-sm">
                    التخصص الأكاديمي
                    <select
                      className={field}
                      value={values.majorId}
                      onChange={(event) =>
                        update('majorId', event.target.value)
                      }
                    >
                      {!major && (
                        <option value={values.majorId}>اختر التخصص</option>
                      )}
                      {majors.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name.ar}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm">
                    المستوى الدراسي
                    <select
                      className={field}
                      value={values.year}
                      onChange={(event) =>
                        update('year', Number(event.target.value))
                      }
                    >
                      {years.map((year) => (
                        <option key={year} value={year}>
                          السنة {year}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </section>

              <section className={panel}>
                <h2 className="text-lg font-extrabold">
                  فئة البطل والاهتمامات
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {roles.map(([id, label, description]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={values.archetype === id}
                      className={
                        button +
                        ' text-right aria-pressed:bg-cyan-300/20 aria-pressed:text-cyan-200'
                      }
                      onClick={() => update('archetype', id)}
                    >
                      <strong className="block">{label}</strong>
                      <span className="text-xs">{description}</span>
                    </button>
                  ))}
                </div>
                <h3 className="mb-2 mt-4 text-sm font-bold">
                  المهارات والاهتمامات
                </h3>
                <div className="flex flex-wrap gap-2">
                  {topics.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      aria-pressed={values.interests.includes(topic)}
                      className={
                        button +
                        ' aria-pressed:bg-violet-300 aria-pressed:text-violet-950'
                      }
                      onClick={() => toggleInterest(topic)}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </section>

              <section className={panel}>
                <h2 className="text-lg font-extrabold">
                  إعدادات المذاكرة والأفاتار
                </h2>
                <label className="mt-4 block text-sm">
                  الهدف اليومي للمذاكرة: {values.dailyGoalHours} ساعة
                  <input
                    className="mt-2 block w-full accent-cyan-300"
                    type="range"
                    min="0.5"
                    max="12"
                    step="0.5"
                    value={values.dailyGoalHours}
                    onChange={(event) =>
                      update('dailyGoalHours', Number(event.target.value))
                    }
                  />
                </label>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {avatars.map(([id, icon, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={values.avatarId === id}
                      className={
                        button +
                        ' aria-pressed:bg-cyan-300/20 aria-pressed:text-cyan-200'
                      }
                      onClick={() => update('avatarId', id)}
                    >
                      <span aria-hidden="true" className="block text-xl">
                        {icon}
                      </span>
                      {label}
                    </button>
                  ))}
                </div>
              </section>
            </fieldset>

            <div className="flex flex-wrap gap-2">
              {editing ? (
                <>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={pending}
                  >
                    {pending ? 'جارٍ الحفظ…' : 'حفظ التعديلات'}
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={pending}
                    onClick={() => {
                      setDraft(null);
                      setError('');
                    }}
                  >
                    إلغاء
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={(event) => {
                    event.preventDefault();
                    setDraft(saved);
                    setMessage('');
                  }}
                >
                  تعديل الملف الشخصي
                </button>
              )}
            </div>
            {error && (
              <p role="alert" className="text-sm text-rose-300">
                {error}
              </p>
            )}
            <p role="status" className="text-sm text-cyan-300">
              {message}
            </p>
          </div>

          {/* البطاقة تقرأ القيم نفسها اللي بتعرضها الحقول فوق. */}
          <aside className="space-y-4">
            <section className={panel + ' border-t-2 border-t-violet-300'}>
              <p className="text-xs text-cyan-300">معاينة بطاقة البطل</p>
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#202434] p-4">
                <span aria-hidden="true" className="text-3xl text-cyan-300">
                  {avatar?.[1] ?? '◈'}
                </span>
                <div className="min-w-0 wrap-break-word">
                  <h2 className="font-extrabold">
                    {values.displayNameOverride.trim() || 'اسم الطالب'}
                  </h2>
                  <p className="text-xs text-cyan-300">{role?.[1]}</p>
                  <p className="mt-1 text-sm text-slate-300">
                    {major?.name.ar ?? 'التخصص غير محدد'} · السنة {values.year}
                  </p>
                </div>
              </div>
              {xp !== null && (
                <p className="mt-4 text-sm">
                  نقاط الخبرة:{' '}
                  <bdi className="font-bold text-amber-300">{xp} XP</bdi>
                </p>
              )}
              <div
                id="badges"
                className="mt-4 flex flex-wrap gap-4 text-sm text-cyan-300"
              >
                <Link
                  className="hover:underline"
                  to={pageUrl(PAGE_IDS.PAGE_ACHIEVEMENTS, {
                    section: 'badge-grid',
                  })}
                >
                  عرض الشارات
                </Link>
                <Link
                  className="hover:underline"
                  to={pageUrl(PAGE_IDS.PAGE_SKILL_TREE)}
                >
                  شجرة المهارات
                </Link>
                <Link
                  className="hover:underline"
                  to={pageUrl(PAGE_IDS.PAGE_UNIVERSITY_JOURNEY, {
                    section: 'transcript',
                  })}
                >
                  السجل الأكاديمي
                </Link>
              </div>
            </section>
            <label
              className={
                panel + ' flex items-center justify-between gap-3 text-sm'
              }
            >
              نشر البطاقة في لوحة الصدارة
              <input
                className="size-4 accent-violet-300"
                type="checkbox"
                checked={values.leaderboardVisible}
                disabled={!editing || pending}
                onChange={(event) =>
                  update('leaderboardVisible', event.target.checked)
                }
              />
            </label>
          </aside>
        </form>
      </div>
    </div>
  );
}
