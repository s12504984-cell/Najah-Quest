import { Icon } from '../../components/shared/Icon.jsx';
import { ACTION_IDS } from '../../constants/actions.js';
import LtrNumbers from '../../components/shared/LtrNumbers.jsx';

const STATUS_LABELS = {
  done: 'مكتمل',
  unlocked: 'تم الفتح',
  active: 'نشط',
  progress: 'قيد التقدم',
  available: 'متاح للفتح',
  locked: 'مقفل',
};

// اللوحة الجانبية: تفاصيل المهارة المختارة + زر الفتح
export default function SkillDetail({
  skill,
  status,
  details,
  sp,
  xp,
  message,
  saving,
  onUnlock,
}) {
  const canAfford = sp >= details.costSp;
  const canUnlock = status === 'available' && canAfford && !saving;

  // شرط النقاط: بيضل "قيد الانتظار" لحد ما تفتح المهارة (زي التصميم)، ومكتوب إذا رصيدك كافي ولا لأ
  const requirements = [...details.requirements];
  if (status === 'available') {
    const enough = sp >= details.costSp;
    requirements.push({
      text: `يتطلب ${details.costSp} نقطة مهارة SP (لديك ${sp}) ${enough ? '(متاحة)' : '(غير كافية)'}`,
      done: false,
    });
  }
  const doneCount = requirements.filter((item) => item.done).length;

  return (
    <aside className="min-w-0 space-y-4">
      <div
        id="skill-detail"
        className="space-y-5 rounded-2xl border border-line bg-panel p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-accent">{details.subtitle}</p>
            <div className="mt-1 flex items-center gap-2">
              <Icon
                name={skill.icon}
                className="text-[1.15rem] rounded-full border border-primary/50 p-1.5 text-primary"
              />
              <h2 className="text-3xl font-extrabold leading-tight">
                {skill.name}
              </h2>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-raised px-3 py-1 text-xs text-muted">
            {STATUS_LABELS[status]}
          </span>
        </div>

        <p className="rounded-xl bg-inset p-4 text-sm leading-7 text-muted">
          {details.description}
        </p>

        {/* الشروط */}
        <section>
          <div className="mb-2 flex justify-between text-xs">
            <span className="text-muted">شروط ومتطلبات التفعيل</span>
            <span className="font-bold text-amber-300">
              <LtrNumbers text={doneCount + ' / ' + requirements.length} /> شروط
              متحققة
            </span>
          </div>
          <ul className="space-y-2">
            {requirements.map((item) => (
              <li
                key={item.text}
                className={
                  'flex items-center gap-2 text-sm ' +
                  (item.done ? '' : 'text-amber-300')
                }
              >
                <Icon
                  name={item.done ? 'check_circle' : 'info'}
                  className={
                    ' ' + (item.done ? 'text-accent' : 'text-amber-300')
                  }
                />
                {item.text}
              </li>
            ))}
          </ul>
        </section>

        {/* التعزيزات */}
        {details.boosts.length > 0 && (
          <section>
            <p className="mb-2 text-xs text-muted">
              تعزيزات القدرات والإحصاءات المكتسبة
            </p>
            <ul className="space-y-2">
              {details.boosts.map((boost) => (
                <li
                  key={boost.label}
                  className="flex items-center justify-between gap-2 rounded-xl bg-raised/60 p-3 text-sm"
                >
                  <span className="flex items-center gap-2 text-muted">
                    <Icon
                      name={boost.icon}
                      className="text-[1.15rem] text-accent"
                    />
                    {boost.label}
                  </span>
                  <span className="font-bold text-accent">{boost.value}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* التكلفة وزر الفتح */}
        <div className="rounded-xl border border-line bg-raised/60 p-4">
          <div className="mb-4 flex justify-between gap-2">
            <div>
              <p className="text-xs text-muted">التكلفة المطلوبة</p>
              <p className="text-xl font-bold">
                <span className="text-amber-300">{details.costSp} SP</span>
              </p>
            </div>
            <div className="text-end">
              <p className="text-xs text-muted">رصيدك الحالي</p>
              <p className="text-sm font-bold text-accent">
                SP {sp} • XP {xp}
              </p>
            </div>
          </div>

          {status === 'unlocked' || status === 'done' ? (
            <p className="flex items-center justify-center gap-2 rounded-xl bg-accent/10 py-3 font-bold text-accent">
              <Icon name="verified" className="text-[1.15rem]" />
              المهارة مفتوحة
            </p>
          ) : (
            <button
              data-action-id={ACTION_IDS.SKILL_TREE_UNLOCK}
              data-entity-id={skill.id}
              onClick={() => onUnlock(skill)}
              disabled={!canUnlock}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-accent to-primary py-3 text-lg font-bold text-inset disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="lock_open" className="text-[1.15rem]" />
              فتح المهارة (+15% كفاءة)
            </button>
          )}

          {status === 'locked' && (
            <p className="mt-2 text-center text-xs text-amber-300">
              المهارة مقفلة: أكمل المتطلبات أولاً.
            </p>
          )}
          {status === 'available' && !canAfford && (
            <p className="mt-2 text-center text-xs text-amber-300">
              نقاط المهارة (SP) لا تكفي.
            </p>
          )}
          {(status === 'active' || status === 'progress') && (
            <p className="mt-2 text-center text-xs text-muted">
              هذه المهارة قيد التقدم، تكتمل بإنهاء المهام المرتبطة بها.
            </p>
          )}
        </div>

        {message && (
          <p
            role="status"
            className="rounded-lg bg-accent/10 p-3 text-center text-sm text-accent"
          >
            {message}
          </p>
        )}
      </div>

      {/* نصيحة */}
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-4">
        <Icon
          name="lightbulb"
          className="text-[1.15rem] rounded-full bg-amber-300/15 p-1.5 text-amber-300"
        />
        <div>
          <p className="text-sm font-bold">نصيحة التآزر التكتيكي</p>
          <p className="text-xs text-muted">
            إتقان تحليل الشبكات يرفع إنتاجية أدوات الهندسة العكسية بنسبة 15%.
          </p>
        </div>
      </div>
    </aside>
  );
}
