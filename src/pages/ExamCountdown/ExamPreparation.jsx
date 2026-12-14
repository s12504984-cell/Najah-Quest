import { Link } from 'react-router';
import { useSave } from '../../hooks/useSave.js';
import { Icon } from '../../components/shared/Icon.jsx';
import { Notice } from '../../components/shared/PageControls.jsx';
import { PAGE_IDS, pageUrl } from '../../routes/routes.js';
import { exams } from '../../services/resources.js';

const shortcuts = [
  {
    page: PAGE_IDS.PAGE_RESOURCES_HUB,
    icon: 'receipt_long',
    query: { category: 'study-notes' },
    label: 'ورقة القوانين والملخصات',
  },
  {
    page: PAGE_IDS.PAGE_DECISION_SIMULATOR,
    icon: 'calculate',
    query: { mode: 'grades' },
    label: 'محاكاة الدرجات',
  },
];

// نعرض مهام التحضير وروابط الموارد والمحاكي للمساق المرتبط بالامتحان.
export function ExamPreparation({ exam, ready, reload }) {
  const { pending, result, error, run } = useSave();
  const items = exam?.prep ?? [];

  // نقرأ أحدث قائمة ثم نغيّر حالة العنصر المحدد فقط ونُعيد تحميل البيانات بعد الحفظ.
  function toggle(itemId, checked) {
    async function saveItem() {
      const current = await exams.get(exam.id);
      if (
        current.userId !== exam.userId ||
        !current.prep?.some(({ id }) => id === itemId)
      )
        throw new Error('بند الاستعداد غير متاح.');
      const prep = current.prep.map((item) =>
        item.id === itemId ? { ...item, checked } : item,
      );
      await exams.patch(exam.id, { prep });
    }
    void run(async () => {
      // تبويبات الامتحان الواحد تحفظ بالتتابع بعد قراءة آخر قائمة.
      if (navigator.locks)
        await navigator.locks.request('najah-prep-' + exam.id, saveItem);
      else await saveItem();
      await reload();
    });
  }

  return (
    <section
      id="war-room"
      aria-labelledby="war-room-title"
      className="rounded-xl border border-line bg-panel p-4 sm:p-5"
    >
      <h2
        id="war-room-title"
        tabIndex={-1}
        className="flex items-center gap-2 text-xl font-extrabold"
      >
        <Icon name="checklist" className="text-accent" /> غرفة الاستعداد
      </h2>
      {items.length ? (
        <ul
          aria-label="مهام استعداد الامتحان"
          className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3"
        >
          {items.map((item) => (
            <li key={item.id}>
              <label className="flex min-h-11 items-center gap-3 rounded-lg border border-line bg-surface/70 px-3 py-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-accent"
                  checked={item.checked}
                  disabled={!ready || pending}
                  onChange={(event) => toggle(item.id, event.target.checked)}
                />
                <span className="min-w-0 break-words">{item.label.ar}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        ready && (
          <p className="mt-2 text-sm text-muted">
            {exam
              ? 'لا توجد مهام استعداد لهذا الامتحان.'
              : 'اختر امتحانًا لعرض مهام الاستعداد.'}
          </p>
        )
      )}
      {exam && (
        <div className="mt-4 flex flex-wrap gap-2">
          {shortcuts.map(({ page, icon, query, label }) => (
            <Link
              key={page}
              className="btn-secondary"
              to={pageUrl(page, {
                query: { ...query, courseId: exam.courseId },
              })}
            >
              <Icon name={icon} /> {label}
            </Link>
          ))}
        </div>
      )}
      {result && <Notice>حُفظت قائمة الاستعداد.</Notice>}
      {error && <Notice error>تعذّر حفظ التغيير.</Notice>}
    </section>
  );
}
