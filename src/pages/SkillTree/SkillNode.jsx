import { Icon } from '../../components/shared/Icon.jsx';
import { ACTION_IDS } from '../../constants/actions.js';
import LtrNumbers from '../../components/shared/LtrNumbers.jsx';

// شكل كل حالة
const BADGE = {
  done: 'bg-accent/15 text-accent',
  unlocked: 'bg-accent/15 text-accent',
  active: 'bg-raised text-foreground',
  progress: 'bg-amber-300/15 text-amber-300',
  available: 'bg-accent/15 text-accent',
  locked: 'bg-raised text-muted',
};

// بطاقة مهارة واحدة — status تُحسب في الصفحة (لأنها تتغير بعد الفتح)
export default function SkillNode({ skill, status, isSelected, onSelect }) {
  const isLocked = status === 'locked';
  const isAvailable = status === 'available';
  const isUnlocked = status === 'unlocked';

  let border = 'border-line';
  if (status === 'active') border = 'border-foreground/60';
  if (isSelected) border = 'border-primary shadow-[0_0_0_2px_#cabeff]';

  let badgeText = skill.badge;
  if (isUnlocked) badgeText = 'تم الفتح';
  if (isAvailable) badgeText = 'متاح للفتح';

  return (
    <button
      data-action-id={ACTION_IDS.SKILL_TREE_SELECT_SKILL}
      data-entity-id={skill.id}
      aria-pressed={isSelected}
      onClick={() => onSelect(skill.id)}
      className={
        'flex min-h-44 flex-col rounded-xl border p-4 text-start transition ' +
        border +
        (isLocked
          ? ' bg-panel/60 opacity-45'
          : ' bg-raised/60 hover:border-muted')
      }
    >
      {/* الشارة والأيقونة */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <span
          className={
            'rounded-full px-2 py-0.5 text-[11px] ' +
            (isAvailable && skill.gold
              ? 'bg-amber-300/15 text-amber-300'
              : BADGE[status])
          }
        >
          {(status === 'done' || isUnlocked) && (
            <Icon name="check_circle" className="me-1 text-xs" />
          )}
          <LtrNumbers text={badgeText} />
        </span>
        <Icon
          name={isLocked ? 'lock' : skill.icon}
          className={
            'rounded-md border border-line p-1 text-[1.15rem] ' +
            (isAvailable || isUnlocked ? 'text-primary' : 'text-muted')
          }
        />
      </div>

      <h4
        className={
          'mb-auto text-lg font-bold leading-snug ' +
          (isLocked ? 'text-muted' : '')
        }
      >
        {skill.name}
      </h4>

      {/* أسفل البطاقة: حسب الحالة */}
      {skill.level && (
        <>
          <div className="mt-3 flex justify-between text-[11px] text-muted">
            <span>
              المستوى <LtrNumbers text={skill.level} />
            </span>
            <span
              className={status === 'done' ? 'text-accent' : 'text-primary'}
            >
              <LtrNumbers text={skill.xp} />
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-inset">
            <div
              className={'h-full rounded-full ' + skill.barColor}
              style={{ width: skill.progress + '%' }}
            />
          </div>
        </>
      )}

      {isAvailable && (
        <div className="mt-3 flex justify-between text-[11px]">
          <span className="text-amber-300">SP {skill.sp} المطلوب</span>
        </div>
      )}

      {isUnlocked && <div className="mt-3 h-1.5 rounded-full bg-accent" />}

      {isLocked && (
        <p
          className={
            'mt-3 text-[11px] ' +
            (skill.lockNoteGold ? 'text-amber-300' : 'text-muted')
          }
        >
          {skill.lockNote}
        </p>
      )}
    </button>
  );
}
