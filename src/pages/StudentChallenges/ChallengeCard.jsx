import { Icon } from '../../components/shared/Icon.jsx';
import { useState } from 'react';
import { ACTION_IDS } from '../../constants/actions.js';
import LtrNumbers from '../../components/shared/LtrNumbers.jsx';

const BUTTON_STYLES = {
  outline: 'border border-line bg-raised hover:border-accent',
  gold: 'bg-amber-300 font-bold text-inset',
};

// كل نوع زر ← الـ Action ID تبعه من العقد
const ACTION_ID_BY_TYPE = {
  submit: ACTION_IDS.STUDENT_CHALLENGES_SUBMIT_SOLUTION,
  record: ACTION_IDS.STUDENT_CHALLENGES_RECORD_DAY,
};

// بطاقة تحدي واحد
export default function ChallengeCard({
  challenge,
  isClaimed,
  saving,
  onRecord,
  onSubmit,
  onClaim,
}) {
  const [showForm, setShowForm] = useState(false);
  const [note, setNote] = useState('');

  const percent = Math.round((challenge.current / challenge.total) * 100);
  const isDone = challenge.current >= challenge.total;
  const isSubmitted = challenge.submissionNote !== '';
  // زر التسجيل بيتعطّل إذا انسجّل اليوم، وزر الإرسال إذا انبعث الحل
  const isLocked =
    saving ||
    (challenge.action === 'record' && challenge.recordedToday) ||
    (challenge.action === 'submit' && isSubmitted);

  let buttonText = challenge.button.text;
  if (challenge.action === 'record' && challenge.recordedToday)
    buttonText = 'تم تسجيل اليوم';
  if (challenge.action === 'submit' && isSubmitted) buttonText = 'تم الإرسال';

  let progressText = `${challenge.current} / ${challenge.total} (${percent}%)`;
  if (challenge.asPercent) progressText = `مكتمل بنسبة ${percent}%`;
  if (challenge.unit)
    progressText = `${challenge.current} / ${challenge.total} ${challenge.unit} (${percent}%)`;

  // الزر الرئيسي حسب نوع التحدي
  function handleMainButton() {
    if (challenge.action === 'submit') setShowForm(!showForm);
    else onRecord(challenge);
  }

  // إرسال الحل: نرفض النص الفاضي
  function handleSubmitForm(event) {
    event.preventDefault();
    if (note.trim() === '') return;
    onSubmit(challenge, note);
    setShowForm(false);
  }

  return (
    <article className="flex flex-col rounded-2xl border border-line bg-panel p-5">
      <div className="mb-2 flex items-start justify-between gap-3 text-xs">
        <span className={challenge.tagColor}>{challenge.tag}</span>
        {challenge.sideBadge ? (
          <span className="shrink-0 rounded-md bg-amber-300/20 px-2 py-1 font-bold text-amber-300">
            {challenge.side}
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1 text-muted">
            <Icon name="schedule" className="text-sm" />
            {isDone ? 'مكتمل' : challenge.side}
          </span>
        )}
      </div>

      <h3 className="mb-2 text-lg font-bold leading-snug">{challenge.title}</h3>
      <p className="mb-5 text-sm leading-6 text-muted">
        {challenge.description}
      </p>

      <div className="mt-auto mb-4">
        <div className="mb-1 flex justify-between text-xs">
          <span className="text-muted">{challenge.progressLabel}</span>
          <span
            className={
              'font-bold ' + (isDone ? 'text-accent' : challenge.progressColor)
            }
          >
            <LtrNumbers text={progressText} />
          </span>
        </div>
        <div className="h-2 rounded-full bg-inset">
          <div
            className={
              'h-full rounded-full ' +
              (isDone ? 'bg-accent' : challenge.barColor)
            }
            style={{ width: percent + '%' }}
          />
        </div>
      </div>

      {/* نموذج إرسال الحل */}
      {showForm && (
        <form onSubmit={handleSubmitForm} className="mb-3 space-y-2">
          <label
            htmlFor={challenge.id + '-note'}
            className="text-xs text-muted"
          >
            اكتب ملاحظة عن حلك (حل تجريبي غير مُقيَّم)
          </label>
          <textarea
            id={challenge.id + '-note'}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={300}
            rows={3}
            className="w-full rounded-lg border border-line bg-inset p-2 text-sm"
          />
          <button
            type="submit"
            disabled={note.trim() === ''}
            className="rounded-lg bg-accent px-4 py-1.5 text-sm font-bold text-inset disabled:opacity-40"
          >
            إرسال
          </button>
        </form>
      )}

      {isSubmitted && (
        <div className="mb-3 rounded-lg bg-accent/10 p-3 text-xs">
          <p className="mb-1 font-bold text-accent">
            حلّك المحفوظ (تجريبي، غير مُقيَّم):
          </p>
          <p className="whitespace-pre-wrap break-words text-muted">
            {challenge.submissionNote}
          </p>
        </div>
      )}

      {challenge.action === 'record' && challenge.recordedToday && !isDone && (
        <p className="mb-3 text-xs text-muted">
          سجّلت اليوم. ارجع بكرا لتسجّل يوم جديد.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-inset p-3">
        <div>
          <p className="flex items-center gap-1 text-sm font-bold text-amber-300">
            <Icon name="stars" className="text-sm" filled />
            {challenge.reward}
          </p>
          {challenge.rewardNote && (
            <p className="text-xs text-muted">{challenge.rewardNote}</p>
          )}
        </div>

        {/* بعد الاكتمال: زر استلام المكافأة (مرة وحدة) */}
        {isDone ? (
          isClaimed ? (
            <span className="flex items-center gap-1 text-sm font-bold text-accent">
              <Icon name="verified" className="text-[1.15rem]" />
              تم الاستلام
            </span>
          ) : (
            <button
              data-action-id={ACTION_IDS.STUDENT_CHALLENGES_CLAIM_REWARD}
              data-entity-id={challenge.id}
              onClick={() => onClaim(challenge)}
              disabled={saving}
              className="flex shrink-0 items-center gap-2 rounded-lg bg-amber-300 px-4 py-2 text-sm font-bold text-inset disabled:opacity-40"
            >
              استلام المكافأة
              <Icon name="redeem" className="text-base" />
            </button>
          )
        ) : (
          <button
            data-action-id={ACTION_ID_BY_TYPE[challenge.action]}
            data-entity-id={challenge.id}
            onClick={handleMainButton}
            disabled={isLocked}
            className={
              'flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm disabled:opacity-40 ' +
              BUTTON_STYLES[challenge.button.style]
            }
          >
            {buttonText}
            <Icon name={challenge.button.icon} className="text-base" />
          </button>
        )}
      </div>
    </article>
  );
}
