import { Icon } from '../../components/shared/Icon.jsx';
import { ACTION_IDS } from '../../constants/actions.js';
import LtrNumbers from '../../components/shared/LtrNumbers.jsx';
// ألوان الشارة (أعلى يسار البطاقة)
const BADGE_STYLES = {
  selected: 'bg-brand/30 text-primary border border-brand',
  cyan: 'bg-raised text-accent',
  gold: 'bg-amber-300/15 text-amber-300',
  muted: 'bg-raised text-muted',
};

const TONES = {
  cyan: 'text-accent',
  gold: 'text-amber-300',
  purple: 'text-primary',
  muted: 'text-muted',
  white: 'text-foreground',
};

// صف البرق (مستوى الصعوبة من 5)
function Bolts({ count }) {
  return (
    <span className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon
          key={n}
          name="bolt"
          filled
          className={'text-sm ' + (n <= count ? 'text-amber-300' : 'text-line')}
        />
      ))}
    </span>
  );
}

// عمود واحد داخل مربع الإحصائيات
function Stat({ stat }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs text-muted">{stat.label}</p>

      {stat.progress !== undefined && (
        <div className="mb-1 h-1.5 rounded-full bg-raised">
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: stat.progress + '%' }}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {stat.bolts && <Bolts count={stat.bolts} />}
        {stat.value && (
          <span
            className={
              'text-sm font-bold ' +
              (TONES[stat.tone] || 'text-foreground') +
              (stat.mono ? ' font-mono' : '')
            }
          >
            {stat.dot && (
              <span className="me-1 inline-block size-1.5 rounded-full bg-accent align-middle" />
            )}
            <LtrNumbers text={stat.value} />
          </span>
        )}
      </div>

      {stat.note && (
        <p className={'mt-1 text-xs ' + (TONES[stat.noteTone] || 'text-muted')}>
          {stat.note}
        </p>
      )}
    </div>
  );
}

// بطاقة تخصص واحد
export default function MajorCard({ major, isSelected, onSelect }) {
  return (
    <article
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      data-action-id={ACTION_IDS.MAJOR_EXPLORER_SELECT_MAJOR}
      data-entity-id={major.id}
      onClick={() => onSelect(major.id)}
      onKeyDown={(event) => event.key === 'Enter' && onSelect(major.id)}
      className={
        'cursor-pointer rounded-2xl border p-5 transition ' +
        (isSelected
          ? 'border-primary bg-raised/60 shadow-[0_0_0_1px_#cabeff]'
          : 'border-line bg-panel hover:border-muted')
      }
    >
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm">
            <span className={'font-bold ' + TONES[major.departmentTone]}>
              {major.department}
            </span>
            <span className="mx-2 text-muted">•</span>
            <span className="font-mono text-xs text-muted">
              CODE: {major.code}
            </span>
          </p>
          <h3 className="mt-1 font-bold">{major.name}</h3>
          <p className="text-xs text-muted">{major.meta}</p>
        </div>
        <span
          className={
            'rounded-md px-3 py-1 text-xs font-bold ' +
            BADGE_STYLES[major.badge.style]
          }
        >
          {major.badge.style === 'selected' && (
            <Icon name="check_circle" className="me-1 text-sm" />
          )}
          {major.badge.text}
        </span>
      </div>

      <ul className="my-3 flex flex-wrap gap-2">
        {major.tags.map((tag) => (
          <li key={tag} className="rounded-md bg-raised px-3 py-1 text-xs">
            {tag}
          </li>
        ))}
      </ul>

      <div className="grid gap-4 rounded-xl bg-inset p-4 sm:grid-cols-3">
        {major.stats.map((stat) => (
          <Stat key={stat.label} stat={stat} />
        ))}
      </div>
    </article>
  );
}
