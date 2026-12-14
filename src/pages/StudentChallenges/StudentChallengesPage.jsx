import { Icon } from '../../components/shared/Icon.jsx';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import ChallengeCard from './ChallengeCard.jsx';
import Leaderboard from './Leaderboard.jsx';
import LtrNumbers from '../../components/shared/LtrNumbers.jsx';
import { ACTION_IDS } from '../../constants/actions.js';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useResource } from '../../hooks/useResource.js';
import { challenges, claims } from '../../services/resources.js';
import { calculateXp } from '../../utils/calculations.js';
import { campusDate, getWeekStart } from '../../utils/dates.js';

// الصفحة بتجيب: محتوى التحديات من ملف fixtures، وتقدّم الطالب ونقاطه من JSON Server
export default function StudentChallengesPage() {
  const { session } = useAuth();
  const userId = session.userId;
  const { data, error, reload } = useFetch('fixtures/student-challenges.json');
  const profile = useResource('profiles', { id: userId });
  const myClaims = useResource('claims', { filters: { userId } });
  const attendance = useResource('attendance', { filters: { userId } });
  const records = useResource('challenges', { filters: { userId } });
  const account = useResource('accounts', { id: userId });

  const all = [profile, myClaims, attendance, records, account];
  const failed = error || all.some((item) => item.status === 'error');
  if (!data || all.some((item) => !item.data)) {
    function retry() {
      reload();
      all.forEach((item) => item.reload());
    }
    return (
      <div className="mx-auto w-full max-w-[90rem] px-4 pt-6 md:px-6">
        <AsyncState status={failed ? 'error' : 'loading'} onRetry={retry} />
      </div>
    );
  }
  return (
    <StudentChallengesContent
      data={data}
      userId={userId}
      profile={profile.data}
      claimList={myClaims.data}
      attendance={attendance.data}
      records={records.data}
      account={account.data}
    />
  );
}

function StudentChallengesContent({
  data,
  userId,
  profile,
  claimList,
  attendance,
  records,
  account,
}) {
  const { TABS, HERO_STATS, FEATURED_RAID, CHALLENGES, SPOILS_XP } = data;

  // نقرأ ?category= من الرابط، وأي قيمة غير معروفة ترجع "الكل"
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCategory = searchParams.get('category');
  const startCategory = TABS.some((tab) => tab.id === urlCategory)
    ? urlCategory
    : 'all';

  const [activeTab, setActiveTab] = useState(startCategory);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const today = campusDate();
  const spoilsKey = 'spoils-' + getWeekStart(today);

  // سجل الطالب لكل تحدي محفوظ على السيرفر، ورقمه: رقم التحدي + رقم الطالب
  function recordIdOf(challengeId) {
    return challengeId + '-' + userId;
  }
  function findRecord(challengeId) {
    return records.find((record) => record.id === recordIdOf(challengeId));
  }
  function isClaimed(sourceKey) {
    return claimList.some((claim) => claim.sourceKey === sourceKey);
  }

  // التقدم = التقدم المبدئي من الملف + الأيام المسجلة على السيرفر
  const challengeList = CHALLENGES.map((challenge) => {
    const record = findRecord(challenge.id);
    const dates = record ? record.completionDates : [];
    return {
      ...challenge,
      current: Math.min(challenge.current + dates.length, challenge.total),
      recordedToday: dates.includes(today),
      submissionNote: record?.submissionNote ?? '',
    };
  });

  // الـ XP المشترك لكل الموقع (نفس الرقم اللي بالقائمة الجانبية)
  const myXp = calculateXp({
    baseXp: profile.baseXp,
    claims: claimList,
    attendance,
    skillDelta: profile.skillState?.xpDelta,
  });
  const claimedCount = challengeList.filter((item) =>
    isClaimed(item.id),
  ).length;
  const spoilsClaimed = isClaimed(spoilsKey);
  const spoilsEligible = claimedCount > 0;

  const visibleChallenges = challengeList.filter(
    (item) => activeTab === 'all' || item.category === activeTab,
  );
  const showRaid = activeTab === 'all' || activeTab === FEATURED_RAID.category;

  // كل الحفظ بيمر من هون: بنمنع الضغط مرتين، وبنعرض رسالة نجاح أو خطأ
  async function save(task, successMessage) {
    if (saving) return;
    setSaving(true);
    try {
      await task();
      setNotice(successMessage);
    } catch {
      setNotice('تعذّر الحفظ، حاول مرة ثانية.');
    } finally {
      setSaving(false);
    }
  }

  // بنعدّل سجل التحدي إذا موجود، أو بننشئه أول مرة
  async function saveRecord(challenge, changes) {
    const record = findRecord(challenge.id);
    if (record) {
      await challenges.patch(record.id, changes);
    } else {
      await challenges.create({
        id: recordIdOf(challenge.id),
        userId,
        title: challenge.title,
        category: challenge.category,
        ...changes,
      });
    }
  }

  // بنضيف مكافأة برقم ثابت، فما بتنحسب مرتين لنفس المصدر
  async function addClaim(sourceKey, xp) {
    const existing = await claims.list({ userId, sourceKey });
    if (existing.length > 0) return;
    await claims.create({
      id: 'claim-' + userId + '-' + sourceKey,
      userId,
      sourceKey,
      xp,
      localDate: today,
      createdAt: new Date().toISOString(),
    });
  }

  // STUDENT_CHALLENGES_FILTER_CATEGORY
  function handleFilterCategory(tabId) {
    setActiveTab(tabId);
    setSearchParams(tabId === 'all' ? {} : { category: tabId }, {
      replace: true,
    });
  }

  // STUDENT_CHALLENGES_RECORD_DAY: يوم واحد بس لكل تاريخ
  function handleRecordDay(challenge) {
    if (challenge.recordedToday || challenge.current >= challenge.total) return;
    const record = findRecord(challenge.id);
    const dates = record ? record.completionDates : [];
    save(
      () => saveRecord(challenge, { completionDates: [...dates, today] }),
      `تم تسجيل يوم ${today} في "${challenge.title}".`,
    );
  }

  // STUDENT_CHALLENGES_SUBMIT_SOLUTION: نص الحل بينحفظ على السيرفر، مرة وحدة
  function handleSubmitSolution(challenge, note) {
    const text = note.trim();
    if (text === '' || text.length > 300 || challenge.submissionNote) return;
    save(
      () => saveRecord(challenge, { submissionNote: text }),
      'تم حفظ الحل (تجريبي، غير مُقيَّم).',
    );
  }

  // STUDENT_CHALLENGES_CLAIM_REWARD: المكافأة تنستلم مرة وحدة بس
  function handleClaimReward(challenge) {
    if (challenge.current < challenge.total || isClaimed(challenge.id)) return;
    save(
      () => addClaim(challenge.id, challenge.rewardXp),
      `تمت إضافة +${challenge.rewardXp} XP إلى رصيدك.`,
    );
  }

  // STUDENT_CHALLENGES_CLAIM_SPOILS: مرة وحدة كل أسبوع، وبعد إكمال تحدي واحد على الأقل
  function handleClaimSpoils() {
    if (spoilsClaimed || !spoilsEligible) return;
    save(
      () => addClaim(spoilsKey, SPOILS_XP),
      `تم استلام غنائم الأسبوع: +${SPOILS_XP} XP.`,
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-[90rem] space-y-6 px-4 pt-6 pb-10 md:px-6 md:pt-8 xl:px-8">
      {/* ===== شريط الحالة ===== */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel p-4">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-sm text-accent">
            <span className="size-2 rounded-full bg-accent" />
            لوحة مكافآت الحرم الجامعي // بروتوكول التحديات النشط
          </p>
          <p className="flex items-center gap-1 text-sm">
            <Icon
              name="emoji_events"
              className="text-[1.15rem] text-amber-300"
            />
            دورة الفصل: الأسبوع 9 من 16
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-2">
            <p className="flex items-center gap-2 rounded-lg border border-line bg-inset px-3 py-2 text-sm">
              <Icon
                name="local_fire_department"
                className="text-[1.15rem] text-amber-300"
              />
              <span className="font-bold text-amber-300">حماسة 5 أسابيع</span>
              <span className="rounded bg-amber-300/20 px-1.5 text-xs font-bold text-amber-300">
                x1.2 XP
              </span>
            </p>
            <p className="flex items-center gap-2 rounded-lg border border-line bg-inset px-3 py-2 text-sm">
              <Icon name="stars" className="text-[1.15rem] text-amber-300" />
              <span className="font-bold text-amber-300">
                خزينة {spoilsClaimed ? 0 : SPOILS_XP} XP
              </span>
              <button
                data-action-id={ACTION_IDS.STUDENT_CHALLENGES_CLAIM_SPOILS}
                onClick={handleClaimSpoils}
                disabled={spoilsClaimed || !spoilsEligible || saving}
                title={spoilsEligible ? '' : 'أكمل تحدي واستلم مكافأته أولاً'}
                className="flex items-center gap-1 rounded-md bg-accent px-3 py-1 font-bold text-inset disabled:opacity-40"
              >
                <Icon name="redeem" className="text-base" />
                {spoilsClaimed ? 'تم الاستلام' : 'استلام الغنائم'}
              </button>
            </p>
            {!spoilsClaimed && !spoilsEligible && (
              <p className="text-xs text-muted">
                الغنائم بتنفتح بعد ما تستلم مكافأة تحدي واحد على الأقل.
              </p>
            )}
          </div>
          <p className="flex items-center gap-2 rounded-lg bg-raised px-4 py-3 text-sm">
            <Icon name="checklist" className="text-[1.15rem]" />
            <span>
              <span className="block text-muted">تقدم الفصل</span>
              <b>
                <LtrNumbers text={34 + claimedCount + ' / 50'} /> مهمة مكتملة
              </b>
            </span>
          </p>
        </div>
      </section>

      {/* ===== العنوان والإحصائيات ===== */}
      <section className="rounded-2xl border border-line bg-panel p-5 md:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="mb-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-bold text-accent">
                العمليات الجماعية • المهام الأكاديمية
              </span>
              <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">
                NAJAH QUEST HUD
              </span>
            </p>
            <h1 tabIndex={-1} className="mb-2 text-xl font-extrabold">
              تحديات وغارات الطلاب // المهام الأكاديمية الجماعية - NAJAH QUEST
            </h1>
            <p className="text-sm leading-7 text-muted">
              شارك في غارات المذاكرة التعاونية، وتحديات حل المسائل الأسبوعية،
              ونافس مع زملائك لكسب أوسمة المجد ونقاط الخبرة XP.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {HERO_STATS.map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-3 rounded-xl border border-line bg-raised/60 p-4"
            >
              <Icon
                name={stat.icon}
                className={'rounded-lg bg-raised p-2 ' + stat.iconColor}
              />
              <div>
                <p className="text-sm text-muted">{stat.label}</p>
                <p className={'font-bold ' + stat.valueColor}>{stat.value}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== التبويبات ===== */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            data-action-id={ACTION_IDS.STUDENT_CHALLENGES_FILTER_CATEGORY}
            aria-pressed={activeTab === tab.id}
            onClick={() => handleFilterCategory(tab.id)}
            className={
              'flex items-center gap-2 rounded-lg px-4 py-2 text-sm ' +
              (activeTab === tab.id
                ? 'bg-brand font-bold text-white'
                : 'border border-line bg-panel hover:text-accent')
            }
          >
            <Icon name={tab.icon} className="text-[1.15rem]" />
            {tab.label}
          </button>
        ))}
      </div>

      {notice && (
        <p
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg bg-accent/10 p-3 text-sm text-accent"
        >
          {notice}
          <button onClick={() => setNotice('')} aria-label="إغلاق">
            <Icon name="close" />
          </button>
        </p>
      )}

      {/* ===== التحديات + لوحة الصدارة ===== */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section id="raids" className="min-w-0 space-y-6">
          {showRaid && (
            <article className="rounded-2xl border border-line bg-gradient-to-bl from-brand/15 to-panel p-5 md:p-6">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <p className="flex items-center gap-2 text-sm">
                  <span className="rounded-md bg-red-700 px-3 py-1 font-bold">
                    غارة جماعية كبرى
                  </span>
                  <span className="text-muted">• {FEATURED_RAID.faculty}</span>
                </p>
                <span className="flex items-center gap-1 rounded-full border border-line px-3 py-1 text-sm text-accent">
                  <Icon name="schedule" className="text-base" />
                  {FEATURED_RAID.timeLeft}
                </span>
              </div>

              <h3 className="mb-2 font-bold">{FEATURED_RAID.title}</h3>
              <p className="mb-5 text-sm leading-7 text-muted">
                {FEATURED_RAID.description}
              </p>

              <div className="mb-5 rounded-xl bg-inset p-4">
                <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                  <span>
                    تقدم الغارة الأكاديمية:{' '}
                    <b className="text-accent">{FEATURED_RAID.progress}%</b>
                  </span>
                  <span className="flex items-center gap-1 font-bold text-amber-300">
                    <Icon name="stars" className="text-sm" filled />
                    {FEATURED_RAID.reward}
                  </span>
                </div>
                <div className="mb-3 h-2.5 rounded-full bg-panel">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-primary via-accent to-amber-300"
                    style={{ width: FEATURED_RAID.progress + '%' }}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <Icon name="groups" className="text-sm text-accent" />
                    <LtrNumbers text={FEATURED_RAID.team} />
                  </span>
                  <span className="font-bold text-foreground">
                    {FEATURED_RAID.done}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex">
                    {FEATURED_RAID.members.map((letter) => (
                      <span
                        key={letter}
                        className="-ms-2 grid size-8 place-items-center rounded-full border-2 border-panel bg-primary text-sm font-bold text-inset first:ms-0"
                      >
                        {letter}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs text-muted">+2 مقاعد متاحة</span>
                </div>
              </div>
            </article>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-bold">
              <Icon name="target" className="text-[1.15rem]" />
              المهام والتحديات النشطة
            </h2>
            <span className="text-sm text-muted">
              تتجدد عند منتصف الليل بتوقيت القدس
            </span>
          </div>

          {visibleChallenges.length === 0 ? (
            <p className="rounded-xl bg-panel p-6 text-center text-muted">
              لا توجد تحديات في هذا التبويب حالياً.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visibleChallenges.map((challenge) => (
                <ChallengeCard
                  key={challenge.id}
                  challenge={challenge}
                  isClaimed={isClaimed(challenge.id)}
                  saving={saving}
                  onRecord={handleRecordDay}
                  onSubmit={handleSubmitSolution}
                  onClaim={handleClaimReward}
                />
              ))}
            </div>
          )}
        </section>

        <Leaderboard
          myXp={myXp}
          data={data}
          profile={profile}
          account={account}
        />
      </div>
    </div>
  );
}
