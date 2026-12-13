import { Icon } from '../../components/shared/Icon.jsx';
import { useState } from 'react';
import SkillNode from './SkillNode.jsx';
import SkillDetail from './SkillDetail.jsx';
import LtrNumbers from '../../components/shared/LtrNumbers.jsx';
import { ACTION_IDS } from '../../constants/actions.js';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { profiles } from '../../services/resources.js';
import { calculateXp } from '../../utils/calculations.js';
import { getDetails } from './skillsData.js';
import sumBy from '../../utils/sumBy.js';

// لون شارة كل مستوى (حسب التصميم)
const TIER_BADGE = {
  1: 'bg-amber-300/20 text-amber-300',
  2: 'bg-accent/20 text-accent',
  3: 'bg-primary/20 text-primary',
  4: 'bg-primary/20 text-primary',
};

// الصفحة بتجيب: شكل الشجرة من ملف fixtures، وتقدّم الطالب من ملفه الشخصي (profile) على JSON Server
export default function SkillTreePage() {
  const { session } = useAuth();
  const { data, error, reload } = useFetch('fixtures/skill-tree.json');
  const profile = useResource('profiles', { id: session.userId });
  const claims = useResource('claims', { filters: { userId: session.userId } });
  const attendance = useResource('attendance', {
    filters: { userId: session.userId },
  });

  const hasError =
    error ||
    profile.status === 'error' ||
    claims.status === 'error' ||
    attendance.status === 'error';
  function retryAll() {
    reload();
    profile.reload();
    claims.reload();
    attendance.reload();
  }

  if (!data || !profile.data || !claims.data || !attendance.data) {
    return (
      <div className="mx-auto w-full max-w-[90rem] px-4 pt-6 md:px-6">
        <AsyncState
          status={hasError ? 'error' : 'loading'}
          onRetry={retryAll}
        />
      </div>
    );
  }
  return (
    <SkillTreeContent
      data={data}
      profile={profile.data}
      claims={claims.data}
      attendance={attendance.data}
    />
  );
}

function SkillTreeContent({ data, profile, claims, attendance }) {
  const {
    BRANCHES,
    TIERS,
    CAREER_MATCHES,
    SKILL_DETAILS,
    START_UNLOCKED_COUNT,
    TOTAL_SKILLS,
    RESET_PENALTY_XP,
  } = data;

  // كل المهارات بقائمة واحدة مع رقم المستوى
  const ALL_SKILLS = [];
  for (const tier of TIERS) {
    for (const skill of tier.skills) {
      ALL_SKILLS.push({ ...skill, tierLevel: tier.level });
    }
  }

  const [branch, setBranch] = useState('cyber');
  const [selectedId, setSelectedId] = useState('reverse');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  // التقدم محفوظ بملف الطالب (profile.skillState) على JSON Server، فكل طالب إله تقدّمه
  const skillState = profile.skillState;
  const unlockedIds = skillState.allocatedIds;
  const sp = skillState.pointsRemaining;
  // الـ XP المشترك لكل الموقع (نفس الرقم اللي بالقائمة الجانبية)
  const xp = calculateXp({
    baseXp: profile.baseXp,
    claims,
    attendance,
    skillDelta: skillState.xpDelta,
  });

  // حالة المهارة: مفتوحة / متاحة / مقفلة ...
  function getStatus(skill) {
    if (unlockedIds.includes(skill.id)) return 'unlocked';
    if (skill.requires)
      return skill.requires.every((id) => unlockedIds.includes(id))
        ? 'available'
        : 'locked';
    return skill.status;
  }

  const selectedSkill = ALL_SKILLS.find((skill) => skill.id === selectedId);
  const selectedStatus = getStatus(selectedSkill);

  function handleSelectSkill(id) {
    setSelectedId(id);
    setMessage('');
  }

  // SKILL_TREE_FILTER_BRANCH
  function handleFilterBranch(id) {
    setBranch(id);
    setMessage('');
  }

  // نحفظ حالة المهارات بالملف الشخصي (طلب PATCH وحد)
  async function saveSkillState(nextState, successMessage) {
    setSaving(true);
    try {
      await profiles.patch(profile.id, { skillState: nextState });
      setMessage(successMessage);
    } catch {
      setMessage('تعذّر الحفظ، ما تغيّر إشي. جرّب مرة ثانية.');
    } finally {
      setSaving(false);
    }
  }

  // SKILL_TREE_UNLOCK: نتأكد من المتطلبات ونقاط المهارة ثم نفتح المهارة
  function handleUnlock(skill) {
    if (saving || getStatus(skill) !== 'available') return;
    if (sp < skill.sp) {
      setMessage('نقاط المهارة (SP) لا تكفي لفتح هذه المهارة.');
      return;
    }
    const nextState = {
      ...skillState,
      allocatedIds: [...unlockedIds, skill.id],
      pointsRemaining: sp - skill.sp,
    };
    saveSkillState(nextState, `تم فتح "${skill.name}" بنجاح!`);
  }

  // SKILL_TREE_RESET: يرجع نقاط المهارة مقابل خصم 100 XP من الـ XP المشترك
  function handleReset() {
    if (saving) return;
    if (unlockedIds.length === 0) {
      setMessage('لا توجد مهارات مفتوحة لإعادة تعيينها.');
      return;
    }
    if (xp < RESET_PENALTY_XP) {
      setMessage('رصيد XP لا يكفي لإعادة التعيين.');
      return;
    }
    if (
      window.confirm(
        `سيتم إرجاع نقاط المهارة مقابل خصم ${RESET_PENALTY_XP} XP. موافق؟`,
      )
    ) {
      const unlockedSkills = ALL_SKILLS.filter((skill) =>
        unlockedIds.includes(skill.id),
      );
      const nextState = {
        allocatedIds: [],
        pointsRemaining: sp + sumBy(unlockedSkills, (skill) => skill.sp),
        xpDelta: skillState.xpDelta - RESET_PENALTY_XP,
      };
      saveSkillState(nextState, 'تمت إعادة التعيين.');
    }
  }
  return (
    <div className="mx-auto w-full min-w-0 max-w-[90rem] space-y-6 px-4 pt-6 pb-10 md:px-6 md:pt-8 xl:px-8">
      {/* ===== رأس الصفحة ===== */}
      <section className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-2xl">
          <p className="mb-3 flex items-center gap-2 text-xs">
            <span className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-accent">
              • مصفوفة القدرات العصبية // مسارات المهارات
            </span>
            <span className="font-mono text-muted">v4.08-ACAD</span>
          </p>
          <h1
            tabIndex={-1}
            className="mb-3 text-4xl font-extrabold leading-tight md:text-5xl"
          >
            شجرة المهارات الأكاديمية RPG // خريطة التطور التقني - NAJAH QUEST
          </h1>
          <p className="text-sm leading-7 text-muted">
            استثمر نقاط المهارة المكتسبة لفتح مسارات احترافية متقدمة في علوم
            الحاسوب وهندسة البرمجيات والذكاء الاصطناعي والأمن السيبراني.
          </p>
        </div>

        <div className="w-full space-y-3 rounded-2xl border border-line bg-panel p-5 sm:w-96">
          <div className="flex items-center gap-3">
            <Icon
              name="deployed_code"
              className="text-[1.15rem] rounded-lg bg-amber-300/15 p-2 text-amber-300"
            />
            <div>
              <p className="text-xl font-bold text-amber-300">SP {sp}</p>
              <p className="text-xs text-muted">
                نقاط المهارة المتاحة: SP {sp}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Icon
              name="hub"
              className="text-[1.15rem] rounded-lg bg-accent/15 p-2 text-accent"
            />
            <div>
              <p className="text-xl font-bold" dir="ltr">
                {START_UNLOCKED_COUNT + unlockedIds.length} / {TOTAL_SKILLS}
              </p>
              <p className="text-xs text-muted">
                المهارات المفتوحة:{' '}
                <LtrNumbers
                  text={
                    START_UNLOCKED_COUNT +
                    unlockedIds.length +
                    '/' +
                    TOTAL_SKILLS
                  }
                />
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Icon
              name="shield"
              className="text-[1.15rem] rounded-lg bg-raised p-2 text-primary"
            />
            <div>
              <p className="text-sm font-bold">
                فئة التخصص النشطة: أديب سايبراني (المستوى 7)
              </p>
              <p className="text-xs text-accent">
                +15% مكافأة في مهام الحماية والاختراق
              </p>
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              data-action-id={ACTION_IDS.SKILL_TREE_RESET}
              onClick={handleReset}
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-line px-3 py-2 text-sm hover:border-accent"
            >
              <Icon name="history" className="text-base" />
              إعادة تعيين ({RESET_PENALTY_XP}- XP)
            </button>
          </div>
        </div>
      </section>

      {/* ===== الفروع ===== */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-panel p-3">
        {BRANCHES.map((item) => (
          <button
            key={item.id}
            data-action-id={ACTION_IDS.SKILL_TREE_FILTER_BRANCH}
            aria-pressed={branch === item.id}
            onClick={() => handleFilterBranch(item.id)}
            className={
              'flex items-center gap-2 rounded-lg px-4 py-2 text-sm ' +
              (branch === item.id
                ? 'border border-brand bg-brand/25 font-bold text-primary'
                : 'text-muted hover:text-foreground')
            }
          >
            <Icon name={item.icon} className="text-[1.15rem]" />
            {item.label}
          </button>
        ))}
      </div>

      {/* ===== الشجرة + التفاصيل ===== */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="min-w-0 space-y-8 rounded-2xl border border-line bg-[radial-gradient(#1f2433_1px,transparent_1px)] bg-inset p-4 [background-size:16px_16px] md:p-6">
          {TIERS.map((tier) => {
            // نعرض الأساسيات + مهارات الفرع المختار
            const tierSkills = tier.skills.filter(
              (skill) =>
                skill.branches.includes('core') ||
                skill.branches.includes(branch),
            );
            return (
              <div key={tier.level}>
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <h3 className="flex items-center gap-2 text-xl font-bold">
                    <span
                      className={
                        'rounded-md px-2 py-0.5 text-xs ' +
                        TIER_BADGE[tier.level]
                      }
                    >
                      المستوى {tier.level}
                    </span>
                    {tier.title}
                  </h3>
                  <p className="text-end text-[11px]">
                    <span className="block text-amber-300">{tier.noteTop}</span>
                    <span className="text-muted">{tier.noteBottom}</span>
                  </p>
                </div>
                {tierSkills.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">
                    لا توجد مهارات في هذا المستوى لهذا الفرع.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                    {tierSkills.map((skill) => (
                      <SkillNode
                        key={skill.id}
                        skill={skill}
                        status={getStatus(skill)}
                        isSelected={skill.id === selectedId}
                        onSelect={handleSelectSkill}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <SkillDetail
          skill={selectedSkill}
          status={selectedStatus}
          details={getDetails(
            SKILL_DETAILS,
            selectedSkill,
            selectedSkill.tierLevel,
            selectedStatus,
          )}
          sp={sp}
          xp={xp}
          message={message}
          saving={saving}
          onUnlock={handleUnlock}
        />
      </div>

      {/* ===== تقاطع المسارات المهنية ===== */}
      <section className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-line bg-panel p-6">
        <div className="max-w-xl">
          <h2 className="mb-2 flex items-center gap-2 text-xl font-bold">
            <Icon
              name="conversion_path"
              className="text-[1.15rem] text-accent"
            />
            تقاطع المسارات المهنية والجاهزية
          </h2>
          <p className="text-sm leading-7 text-muted">
            المهارات المحددة حالياً تلبي المتطلبات الجامعية والمهنية للتوظيف.
            تغطي حالياً <b className="text-accent">60%</b> من متطلبات "محلل أمن
            سيبراني" و <b className="text-accent">42%</b> من متطلبات "مهندس
            برمجيات ونظم خلفية".
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {CAREER_MATCHES.map((career) => (
            <div
              key={career.title}
              className="w-44 rounded-xl border border-line bg-raised/60 p-4"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <p className="text-sm font-bold">{career.title}</p>
                <Icon
                  name={career.icon}
                  className="text-[1.15rem] text-amber-300"
                />
              </div>
              <p className="mb-1 text-xs text-accent">
                {career.percent}% متكامل
              </p>
              <div className="mb-2 h-1.5 rounded-full bg-inset">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: career.percent + '%' }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-muted">
                <span>
                  مهارات مكتملة <LtrNumbers text={career.skills} />
                </span>
                <span>المتوقع: {career.season}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
