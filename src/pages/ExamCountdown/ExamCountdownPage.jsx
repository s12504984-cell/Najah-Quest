import { useSave } from '../../hooks/useSave.js';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { Dialog } from '../../components/shared/Dialog.jsx';
import { Icon } from '../../components/shared/Icon.jsx';
import { PageContainer } from '../../components/shared/PageContainer.jsx';
import {
  Action,
  Field,
  Notice,
} from '../../components/shared/PageControls.jsx';
import { ACTION_IDS } from '../../constants/actions.js';
import { TERMS } from '../../constants/domain.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCountdown } from '../../hooks/useCountdown.js';
import { useResource } from '../../hooks/useResource.js';
import { PAGE_IDS, pageUrl } from '../../routes/routes.js';
import { exams } from '../../services/resources.js';
import { ExamEditor } from './ExamEditor.jsx';
import { ExamCards, ExamHero } from './ExamOverview.jsx';
import { ExamPreparation } from './ExamPreparation.jsx';
import { defaultPrep, examEnd, examTitle, isUpcoming } from './examDetails.js';

const seasons = [
  ['', 'كل الفترات'],
  ...TERMS.map(({ id, label }) => [id, label.ar]),
];

// نختار أول امتحان قادم، ثم امتحانًا جاريًا، ثم آخر امتحان في القائمة المرتبة.
function preferredExam(records, now) {
  return (
    records.find((exam) => isUpcoming(exam, now)) ??
    records.find(
      (exam) => exam.status === 'scheduled' && examEnd(exam) > now,
    ) ??
    records.at(-1)
  );
}

// نعرض التأكيد أولًا ونترك تنفيذ الحذف للصفحة عبر الدالة remove.
function DeleteDialog({ exam, remove, close }) {
  const { pending: busy, error, run } = useSave();
  return (
    <Dialog open title="حذف الامتحان" onClose={() => !busy && close()}>
      <p className="break-words text-muted">
        هل تريد حذف «{examTitle(exam)}» من مواعيدك؟
      </p>
      {error && <Notice error>تعذّر حذف الامتحان. أعد المحاولة.</Notice>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Action
          variant="danger"
          onClick={() => run(() => remove(exam))}
          disabled={busy}
        >
          {busy ? 'جارٍ الحذف…' : 'تأكيد الحذف'}
        </Action>
        <Action onClick={close} disabled={busy}>
          إلغاء
        </Action>
      </div>
    </Dialog>
  );
}

// تربط الصفحة بين الامتحان المختار والعد التنازلي وقائمة التحضير.
export default function ExamCountdownPage() {
  const {
    session: { userId },
  } = useAuth();
  // نطلب امتحانات الطالب فقط ونستخدم دليل المساقات لعرض أسمائها.
  const examLoad = useResource('exams', { filters: { userId } });
  const courseLoad = useResource('courses');
  const navigate = useNavigate();
  const { search } = useLocation();
  // تحدّد حالة dialog النافذة المفتوحة، وتحمل feedback رسالة نتيجة العملية.
  const [dialog, setDialog] = useState(null);
  const [feedback, setFeedback] = useState('');

  // نقرأ الفصل والامتحان من الرابط لدعم الانتقال من صفحة الرحلة الجامعية.
  const query = new URLSearchParams(search);
  const requestedSeason = query.get('season');
  const season = TERMS.find(({ id }) => id === requestedSeason)?.id;
  const requestedId = query.get('examId');
  const courses = courseLoad.data ?? [];
  // نصفّي امتحانات الفصل عند اختياره، ثم نرتّبها من الأقدم إلى الأحدث.
  const records = (examLoad.data ?? [])
    .filter((exam) => !season || exam.termId === season)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const ends = records
    .filter(({ status }) => status === 'scheduled')
    .map(examEnd)
    .filter(Number.isFinite);
  const lastEnd = ends.length
    ? new Date(Math.max(...ends)).toISOString()
    : null;
  // نحدّث الوقت في مكان واحد حتى ينتهي آخر امتحان مجدول.
  const { now } = useCountdown(lastEnd);
  const exact = records.find(({ id }) => id === requestedId);
  // نعطي أولوية للامتحان المحدد في الرابط إذا كان ضمن القائمة الحالية.
  const selected = exact ?? preferredExam(records, now);
  const others = records.filter(({ id }) => id !== selected?.id);
  const past = others.filter((exam) => !isUpcoming(exam, now)).reverse();
  const upcoming = others.filter((exam) => isUpcoming(exam, now));
  const ready = ['ready', 'empty'].includes(examLoad.status);

  // نحدّث الرابط ثم ننتقل إلى القسم المطلوب داخل الصفحة.
  function openExam(examId, term = season, section) {
    navigate(
      pageUrl(PAGE_IDS.PAGE_EXAM_COUNTDOWN, {
        query: { examId, season: term },
        section,
      }),
    );
    if (!examId) return;
    const area = document.getElementById(section ?? 'exam-feature');
    area?.querySelector('h2')?.focus({ preventScroll: true });
    area?.scrollIntoView({ block: 'start' });
  }

  // نحدّث الامتحان الموجود أو ننشئ امتحانًا جديدًا بقائمة تحضير أولية.
  async function save(data) {
    const exam = dialog.exam;
    if (exam?.translation)
      data.translation = { ...exam.translation, ar: data.title };
    const saved = exam
      ? await exams.patch(exam.id, data)
      : await exams.create({ ...data, userId, prep: defaultPrep });
    setDialog(null);
    setFeedback(exam ? 'حُفظت تعديلات الامتحان.' : 'أضيف الامتحان إلى مواعيدك.');
    openExam(saved.id, season ? saved.termId : undefined);
  }

  // بعد الحذف نختار امتحانًا بديلًا من السجلات المتبقية.
  async function remove(exam) {
    await exams.remove(exam.id);
    setDialog(null);
    setFeedback('أُزيل الامتحان من مواعيدك.');
    openExam(
      preferredExam(
        records.filter(({ id }) => id !== exam.id),
        Date.now(),
      )?.id,
    );
  }

  const actions = (
    <>
      <Field
        label="تصفية الفترة الدراسية"
        options={seasons}
        value={season ?? ''}
        onChange={(event) => openExam(undefined, event.target.value || null)}
      />
      <Action
        variant="primary"
        icon="add_circle"
        disabled={!courses.length}
        onClick={() => setDialog({ type: 'editor' })}
      >
        إضافة امتحان
      </Action>
      <Link
        className="btn-secondary"
        data-action={ACTION_IDS.EXAM_COUNTDOWN_VIEW_PERKS}
        to={pageUrl(PAGE_IDS.PAGE_ACHIEVEMENTS, { section: 'badge-grid' })}
      >
        استعراض الأوسمة
      </Link>
    </>
  );

  return (
    <PageContainer
      title="غرفة حرب الامتحانات والعد التنازلي"
      actions={actions}
      subtitle="تابع مواعيد امتحاناتك، راجع جاهزيتك ونظّم خطوات الاستعداد."
    >
      <div className="grid min-w-0 gap-6 sm:gap-8">
        <Notice>{feedback}</Notice>
        {ready && ((requestedId && !exact) || (requestedSeason && !season)) && (
          <p
            role="status"
            className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-200"
          >
            {requestedId && !exact && 'الامتحان المطلوب غير متاح. '}
            {requestedSeason && !season && 'الفترة المطلوبة غير معروفة.'}
          </p>
        )}
        {(!examLoad.data || examLoad.status === 'error') && (
          <AsyncState status={examLoad.status} onRetry={examLoad.reload} />
        )}
        {courseLoad.status === 'error' && (
          <AsyncState
            status="error"
            message="تعذّر تحميل المساقات."
            onRetry={courseLoad.reload}
          />
        )}
        {selected && (
          <ExamHero
            exam={selected}
            now={now}
            course={courses.find(({ id }) => id === selected.courseId)}
            onWarRoom={() => openExam(selected.id, season, 'war-room')}
            onEdit={() => setDialog({ type: 'editor', exam: selected })}
            onDelete={() => setDialog({ type: 'delete', exam: selected })}
          />
        )}
        <ExamPreparation
          key={selected?.id}
          exam={selected}
          ready={ready}
          reload={examLoad.reload}
        />

        <section
          id="upcoming-exams"
          aria-labelledby="upcoming-exams-title"
          className="space-y-4"
        >
          <h2
            id="upcoming-exams-title"
            className="flex items-center gap-2 text-xl font-extrabold"
          >
            <Icon name="radar" /> الامتحانات القادمة
          </h2>
          {upcoming.length > 0 ? (
            <ExamCards records={upcoming} onSelect={openExam} />
          ) : (
            ready && (
              <AsyncState
                status="empty"
                message={
                  selected
                    ? 'لا توجد امتحانات قادمة أخرى في هذه الفترة.'
                    : 'لا توجد امتحانات في هذه الفترة.'
                }
              />
            )
          )}
          {past.length > 0 && (
            <details className="rounded-xl border border-line bg-panel/50 p-4">
              <summary className="mb-3 cursor-pointer font-bold text-primary">
                الامتحانات السابقة والملغاة
              </summary>
              <ExamCards records={past} onSelect={openExam} />
            </details>
          )}
        </section>
      </div>
      {dialog?.type === 'editor' && (
        <ExamEditor
          exam={dialog.exam}
          term={season}
          courses={courses}
          onSave={save}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === 'delete' && (
        <DeleteDialog
          exam={dialog.exam}
          remove={remove}
          close={() => setDialog(null)}
        />
      )}
    </PageContainer>
  );
}
