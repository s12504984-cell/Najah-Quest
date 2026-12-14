import { Icon } from '../../components/shared/Icon.jsx';
import { useState } from 'react';
import { Link } from 'react-router';
import { ACTION_IDS } from '../../constants/actions.js';
import { PAGE_IDS, pageUrl } from '../../routes/routes.js';

// العمود الجانبي: لوحة الصدارة + الامتيازات + موسوعة القواعد
export default function Leaderboard({ myXp, data, profile, account }) {
  const { RANK_TABS, LEADERS, RULES } = data;
  const [scope, setScope] = useState('global');
  const [showRules, setShowRules] = useState(false);

  // STUDENT_CHALLENGES_FILTER_RANK: نعرض أول 3 بالتبويب المختار
  const scopeLeaders = LEADERS.filter((leader) =>
    leader.scopes.includes(scope),
  );
  const rows = scopeLeaders.slice(0, 3);

  // بيانات الطالب المسجّل فعلياً (مش اسم ثابت)
  const myName = profile.displayNameOverride || account.displayName.ar;
  const isVisible = profile.leaderboardVisible === true;

  // الترتيب = 1 + عدد اللي نقاطهم أعلى مني بنفس التبويب
  const higher = scopeLeaders.filter((leader) => leader.xp > myXp).length;
  const myRank = higher + 1;
  const totalPlayers = scopeLeaders.length + 1;

  // كم نقطة ناقصتني لأوصل للمركز الثالث
  const thirdXp = rows.length === 3 ? rows[2].xp : 0;
  const xpToTop3 = Math.max(thirdXp - myXp + 1, 0);

  return (
    <aside className="min-w-0 space-y-4">
      <section
        id="rankings"
        className="rounded-2xl border border-line bg-panel p-5"
      >
        <div className="mb-1 flex items-start justify-between gap-2">
          <h2 className="flex items-start gap-2 font-bold">
            <Icon name="trophy" className="text-[1.15rem] text-amber-300" />
            لوحة صدارة المغامرين الأكاديميين (Leaderboard)
          </h2>
          <span className="shrink-0 text-xs text-muted">فصل خريف 2024</span>
        </div>
        <p className="mb-4 text-sm text-muted">
          الفرسان الأكثر حصاداً للنقاط في كلية تكنولوجيا المعلومات
        </p>

        <div className="mb-4 grid grid-cols-3 gap-1 rounded-lg bg-inset p-1">
          {RANK_TABS.map((tab) => (
            <button
              key={tab.id}
              data-action-id={ACTION_IDS.STUDENT_CHALLENGES_FILTER_RANK}
              aria-pressed={scope === tab.id}
              onClick={() => setScope(tab.id)}
              className={
                'rounded-md py-1.5 text-sm ' +
                (scope === tab.id
                  ? 'bg-raised font-bold text-accent'
                  : 'text-muted')
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        <ol className="space-y-2">
          {rows.map((leader, index) => (
            <li
              key={leader.name}
              className="flex items-center gap-3 rounded-xl border border-line bg-raised/60 p-3"
            >
              <span
                className={
                  'grid size-7 place-items-center rounded-full text-sm font-bold ' +
                  (index === 0 ? 'bg-amber-300 text-inset' : 'bg-inset')
                }
              >
                {index + 1}
              </span>
              <span className="grid size-8 place-items-center rounded-full border border-amber-300/50 text-[10px] text-amber-300">
                {leader.initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{leader.name}</p>
                <p className="text-xs text-muted">{leader.level}</p>
              </div>
              <span className="flex items-center gap-1 text-sm font-bold text-amber-300">
                XP {leader.xp.toLocaleString('en')}
                <Icon name="stars" className="text-sm" filled />
              </span>
            </li>
          ))}
        </ol>

        <p className="my-2 text-center tracking-[0.3em] text-muted">•••••</p>

        {/* ترتيب الطالب الحالي: بيحترم خيار الخصوصية من الملف الشخصي */}
        <div className="rounded-xl border border-brand bg-brand/20 p-3">
          <div className="flex items-center gap-3">
            <span className="grid size-7 place-items-center rounded-full bg-accent text-sm font-bold text-inset">
              {isVisible ? myRank : '—'}
            </span>
            <Icon
              name="person"
              className="text-[1.15rem] size-8 rounded-full bg-raised p-1.5 text-primary"
              filled
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{myName}</p>
              <p className="text-xs text-muted">
                {isVisible
                  ? `المركز ${myRank} من ${totalPlayers}`
                  : 'مخفي عن لوحة الصدارة'}
              </p>
            </div>
            <p className="shrink-0 text-sm font-bold text-amber-300">
              XP {myXp.toLocaleString('en')}
            </p>
          </div>
          {!isVisible && (
            <p className="mt-2 text-xs text-muted">
              ترتيبك ما بيظهر للزملاء. بتقدر تغيّر هاد من{' '}
              <Link
                to={pageUrl(PAGE_IDS.PAGE_STUDENT_PROFILE)}
                className="font-bold text-accent underline"
              >
                الملف الشخصي
              </Link>
              .
            </p>
          )}
        </div>

        {/* الامتيازات */}
        <div className="mt-4 rounded-xl bg-inset p-4">
          <p className="mb-2 flex items-center gap-2 font-bold text-amber-300">
            <Icon name="military_tech" className="text-[1.15rem]" />
            امتيازات المراكز الثلاثة الأولى
          </p>
          <p className="mb-3 text-sm leading-6 text-muted">
            احتل أحد المراكز الثلاثة الأولى بحلول يوم الأحد لفتح{' '}
            <b className="text-foreground">"وسام شرف الكلية الهولوغرامي"</b>{' '}
            وتصريح حجز أولوية مختبرات الحوسبة المتقدمة.
          </p>
          <div className="flex justify-between text-sm">
            <span className="text-muted">
              النقاط الناقصة لتدخل المراكز الثلاثة الأولى:
            </span>
            <span className="font-bold text-accent">
              {xpToTop3 > 0 ? '+' + xpToTop3 + ' XP' : 'أنت ضمنهم'}
            </span>
          </div>
        </div>
      </section>

      {/* موسوعة القواعد — STUDENT_CHALLENGES_RULES */}
      <button
        data-action-id={ACTION_IDS.STUDENT_CHALLENGES_RULES}
        onClick={() => setShowRules(true)}
        className="flex w-full items-center gap-3 rounded-2xl border border-line bg-panel p-4 text-start hover:border-muted"
      >
        <Icon
          name="menu_book"
          className="text-[1.15rem] rounded-lg bg-raised p-2"
        />
        <span className="min-w-0 flex-1">
          <span className="block font-bold">موسوعة قواعد المهام</span>
          <span className="block truncate text-xs text-muted">
            تعرف على ميثاق النقابة وقواعد توزيع النقاط
          </span>
        </span>
        <Icon name="open_in_new" className="text-[1.15rem] text-muted" />
      </button>

      {/* نافذة القواعد (تُغلق بزر الإغلاق أو Escape) */}
      {showRules && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
          onClick={() => setShowRules(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rules-title"
            className="w-full max-w-md rounded-2xl border border-line bg-panel p-6"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.key === 'Escape' && setShowRules(false)}
          >
            <h2 id="rules-title" className="mb-3 text-lg font-bold">
              موسوعة قواعد المهام
            </h2>
            <ul className="mb-5 space-y-2 text-sm text-muted">
              {RULES.map((rule) => (
                <li key={rule}>• {rule}</li>
              ))}
            </ul>
            <button
              autoFocus
              onClick={() => setShowRules(false)}
              className="rounded-lg bg-primary px-4 py-2 font-bold text-inset"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
