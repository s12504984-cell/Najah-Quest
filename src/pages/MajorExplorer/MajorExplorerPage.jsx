import { Icon } from '../../components/shared/Icon.jsx';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import MajorCard from './MajorCard.jsx';
import MajorSidePanel from './MajorSidePanel.jsx';
import LtrNumbers from '../../components/shared/LtrNumbers.jsx';
import { ACTION_IDS } from '../../constants/actions.js';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import useFetch from '../../hooks/useFetch.js';

// الصفحة بتجيب بياناتها من الـ Mock API، وبعدها بتعرض المحتوى
export default function MajorExplorerPage() {
  const { data, error, reload } = useFetch('fixtures/major-explorer.json');
  if (!data) {
    return (
      <div className="mx-auto w-full max-w-[90rem] px-4 pt-6 md:px-6">
        <AsyncState status={error ? 'error' : 'loading'} onRetry={reload} />
      </div>
    );
  }
  return <MajorExplorerContent data={data} />;
}

function MajorExplorerContent({ data }) {
  const { FILTER_CHIPS, MAJORS, COMPARISON, FACULTY_OPTIONS, DEGREE_OPTIONS } =
    data;

  // نقرأ ?majorId= من الرابط (إذا جاي من صفحة ثانية)
  const [searchParams, setSearchParams] = useSearchParams();
  const urlMajorId = searchParams.get('majorId');
  const urlIsValid = MAJORS.some((major) => major.id === urlMajorId);

  const [search, setSearch] = useState('');
  const [faculty, setFaculty] = useState('all');
  const [degree, setDegree] = useState('all');
  const [sortBy, setSortBy] = useState('fit');
  const [activeChip, setActiveChip] = useState('الكل');
  const [selectedId, setSelectedId] = useState(
    urlIsValid ? urlMajorId : 'major-cs',
  );
  const [showNotice, setShowNotice] = useState(
    Boolean(urlMajorId) && !urlIsValid,
  );

  // فلترة ثم ترتيب
  const text = search.trim().toLowerCase();
  const visibleMajors = MAJORS.filter(
    (major) => activeChip === 'الكل' || major.chip === activeChip,
  )
    .filter((major) => faculty === 'all' || major.facultyId === faculty)
    .filter((major) => degree === 'all' || major.degree === degree)
    .filter(
      (major) =>
        text === '' ||
        major.name.toLowerCase().includes(text) ||
        major.code.toLowerCase().includes(text) ||
        major.tags.some((tag) => tag.includes(text)),
    )
    .sort((a, b) => (sortBy === 'fit' ? b.fit - a.fit : a.hours - b.hours));

  const selectedMajor = MAJORS.find((major) => major.id === selectedId);

  // MAJOR_EXPLORER_SELECT_MAJOR: نختار التخصص ونحدّث الرابط
  function handleSelectMajor(id) {
    setSelectedId(id);
    setShowNotice(false);
    setSearchParams({ majorId: id }, { replace: true });
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-[90rem] space-y-6 px-4 pt-6 pb-10 md:px-6 md:pt-8 xl:px-8">
      {/* ===== رأس الصفحة ===== */}
      <section className="rounded-2xl border border-line bg-panel p-5 md:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-accent">
            • أرشيف الكوديكس الأكاديمي // كلية تكنولوجيا المعلومات والهندسة
          </span>
          <span className="text-muted">
            | منظومة بوصلة المستقبل الأكاديمي - NAJAH QUEST
          </span>
        </div>
        <p className="mb-4 inline-flex items-center gap-1 rounded-md border border-amber-300/40 px-3 py-1 text-xs text-amber-300">
          <Icon name="verified" className="text-sm" />
          خطط دراسية معتمدة رسمياً (2024-2028)
        </p>

        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              tabIndex={-1}
              className="mb-2 text-xl font-extrabold md:text-2xl"
            >
              مستكشف التخصصات والمسارات // بوصلة المستقبل الأكاديمي - NAJAH
              QUEST
            </h1>
            <p className="text-sm leading-7 text-muted">
              استكشف تخصصات كلية تكنولوجيا المعلومات والهندسة في جامعة النجاح
              الوطنية، وقارن بين الخطط الدراسية، واكتشف مجالات العمل ومعدلات
              التوظيف.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-line bg-inset p-3">
              <Icon name="hub" className="text-[1.15rem] text-primary" />
              <div>
                <p className="text-xs text-muted">التخصصات المفهرسة</p>
                <p className="font-bold">24 تخصصاً</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-line bg-inset p-3">
              <Icon name="trending_up" className="text-[1.15rem] text-accent" />
              <div>
                <p className="text-xs text-muted">مواءمة سوق العمل</p>
                <p className="font-mono font-bold text-amber-300">94.8% AVG</p>
              </div>
            </div>
          </div>
        </div>

        {/* البحث والقوائم */}
        <div className="mb-3 grid gap-3 md:grid-cols-4">
          <label className="flex items-center gap-2 rounded-lg border border-line bg-inset px-3 py-2">
            <Icon name="search" className="text-[1.15rem] text-muted" />
            <input
              data-action-id={ACTION_IDS.MAJOR_EXPLORER_SEARCH}
              aria-label="ابحث عن تخصص"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="علم الحاسوب"
              className="w-full bg-transparent text-sm outline-none placeholder:text-foreground"
            />
          </label>
          <select
            data-action-id={ACTION_IDS.MAJOR_EXPLORER_FILTER_FACULTY}
            aria-label="الكلية"
            value={faculty}
            onChange={(event) => setFaculty(event.target.value)}
            className="rounded-lg border border-line bg-inset px-3 py-2 text-sm"
          >
            {FACULTY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            data-action-id={ACTION_IDS.MAJOR_EXPLORER_FILTER_DEGREE}
            aria-label="الدرجة العلمية"
            value={degree}
            onChange={(event) => setDegree(event.target.value)}
            className="rounded-lg border border-line bg-inset px-3 py-2 text-sm"
          >
            {DEGREE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            data-action-id={ACTION_IDS.MAJOR_EXPLORER_SORT_MAJOR}
            aria-label="الترتيب"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="rounded-lg border border-line bg-inset px-3 py-2 text-sm"
          >
            <option value="fit">ترتيب: أعلى نسبة توافق</option>
            <option value="hours">ترتيب: أقل عدد ساعات</option>
          </select>
        </div>

        {/* أزرار التصفية */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">أزرار التصفية:</span>
          {FILTER_CHIPS.map((chip) => (
            <button
              key={chip}
              data-action-id={ACTION_IDS.MAJOR_EXPLORER_FILTER_CATEGORY}
              aria-pressed={activeChip === chip}
              onClick={() => setActiveChip(chip)}
              className={
                'rounded-lg px-4 py-2 text-sm ' +
                (activeChip === chip
                  ? 'bg-brand font-bold text-white'
                  : 'border border-line bg-inset hover:text-accent')
              }
            >
              {chip}
            </button>
          ))}
        </div>
      </section>

      {showNotice && (
        <p
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg bg-amber-300/10 p-3 text-sm text-amber-300"
        >
          التخصص المطلوب في الرابط غير موجود، تم عرض علم الحاسوب بدلاً منه.
          <button
            data-action-id={ACTION_IDS.MAJOR_EXPLORER_DISMISS_NOTICE}
            onClick={() => setShowNotice(false)}
            aria-label="إغلاق"
          >
            <Icon name="close" />
          </button>
        </p>
      )}

      {/* ===== القائمة + اللوحة الجانبية ===== */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-bold">المخططات والخطط الدراسية</h2>
            <span className="rounded-full bg-raised px-3 py-1 text-xs text-accent">
              {visibleMajors.length} تخصصات مطابقة
            </span>
            <span className="text-xs text-muted">
              انقر لعرض الملف والتحليل التفصيلي
            </span>
          </div>

          {visibleMajors.length === 0 && (
            <p className="rounded-xl bg-panel p-6 text-center text-muted">
              لا توجد تخصصات مطابقة.
            </p>
          )}

          {visibleMajors.map((major) => (
            <MajorCard
              key={major.id}
              major={major}
              isSelected={major.id === selectedId}
              onSelect={handleSelectMajor}
            />
          ))}
          {/* ===== جدول المقارنة ===== */}
          <section className="rounded-2xl border border-line bg-panel p-5">
            <div className="mb-1 flex flex-wrap justify-between gap-2">
              <h2 className="flex items-center gap-2 font-bold">
                <Icon
                  name="auto_awesome"
                  className="text-[1.15rem] text-primary"
                />
                مقارنة التخصصات المحددة
              </h2>
              <span className="text-xs text-muted">مقارنة تحليلية شاملة</span>
            </div>
            <p className="mb-4 text-sm text-muted">
              مقارنة بين الساعات المعتمدة، صعوبة المقررات، ومتطلبات سوق العمل
              الفلسطيني والإقليمي.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th className="p-3 text-start font-normal">التخصص</th>
                    <th className="p-3 text-start font-normal">
                      الساعات المعتمدة
                    </th>
                    <th className="p-3 text-start font-normal">
                      صعوبة المقررات
                    </th>
                    <th className="p-3 text-start font-normal">
                      سوق العمل الفلسطيني
                    </th>
                    <th className="p-3 text-start font-normal">
                      السوق الإقليمي والخليج
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON.map((row) => (
                    <tr key={row.name} className="border-b border-line/60">
                      <td className={'p-3 font-bold ' + row.nameTone}>
                        {row.name}
                      </td>
                      <td className="p-3 font-mono">
                        {row.hours}{' '}
                        <span className="text-xs text-muted">ساعة</span>
                      </td>
                      <td className="p-3 text-amber-300">
                        <LtrNumbers text={row.difficulty} />
                      </td>
                      <td className={'p-3 ' + row.localTone}>{row.local}</td>
                      <td className={'p-3 ' + row.regionalTone}>
                        {row.regional}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </section>

        <MajorSidePanel
          key={selectedMajor.id}
          major={selectedMajor}
          data={data}
        />
      </div>
    </div>
  );
}
