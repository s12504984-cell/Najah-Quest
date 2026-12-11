import { useState } from 'react';
import { Link } from 'react-router';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { NAVIGATION } from '../../routes/navigation.js';
import { PAGE_IDS, pageUrl } from '../../routes/routes.js';
import { Icon } from './Icon.jsx';

const brandClass =
  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg text-sm font-extrabold text-foreground';
const controlClass =
  'relative grid size-11 shrink-0 place-items-center rounded-lg border border-line/65 bg-panel text-primary hover:bg-raised';
const features = [
  ['مؤقت التركيز', PAGE_IDS.PAGE_STUDY_PLANNER, 'timer'],
  ['جلسات التركيز', PAGE_IDS.PAGE_STUDY_PLANNER, 'focus-blocks'],
  ['غرفة الاستعداد', PAGE_IDS.PAGE_EXAM_COUNTDOWN, 'war-room'],
  ['سجل السيناريوهات', PAGE_IDS.PAGE_DECISION_SIMULATOR, 'scenario-history'],
].map(([label, pageId, section]) => ({
  label,
  url: pageUrl(pageId, { section }),
}));

export function BrandLink() {
  return (
    <Link className={brandClass} to={pageUrl(PAGE_IDS.PAGE_HOME)}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand/25 text-accent">
        <Icon name="stadia_controller" />
      </span>
      <span>
        رحلة <span className="text-accent">النجاح</span>
      </span>
    </Link>
  );
}

export function AppHeader({
  variant = 'app',
  unreadCount = 0,
  onOpenNotifications,
  onOpenProfile,
}) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(false);
  const allCourses = useResource('courses', { enabled: !!query.trim() });
  const search = query.trim().toLowerCase();
  const pages = NAVIGATION.map((entry) => ({
    label: t(entry.labelKey),
    url: pageUrl(entry.pageId),
  }));
  const navigationMatches = [...pages, ...features].filter(({ label }) =>
    label.toLowerCase().includes(search),
  );
  const courseMatches = (allCourses.data ?? [])
    .filter(({ title, code }) =>
      (title.ar + ' ' + code).toLowerCase().includes(search),
    )
    .map((course) => ({
      label: course.title.ar,
      url: pageUrl(PAGE_IDS.PAGE_STUDY_PLANNER, {
        query: { courseId: course.id },
        section: 'focus-blocks',
      }),
    }));
  const showResults = active && !!search;
  const matches = [...navigationMatches, ...courseMatches].slice(0, 8);

  return (
    <header className="sticky top-0 z-20 flex min-h-17 flex-wrap items-center gap-2 border-b border-line/45 bg-inset/90 px-4 py-2 backdrop-blur-sm md:gap-4 md:px-6 xl:px-8">
      <div className={variant === 'app' ? 'lg:hidden' : ''}>
        <BrandLink />
      </div>
      <div
        className="relative order-last w-full min-w-0 sm:order-none sm:max-w-md sm:flex-1"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setActive(false);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setActive(false);
        }}
      >
        <label className="flex min-h-10 items-center gap-2 rounded-lg border border-line/50 bg-panel ps-3 pe-2 text-muted">
          <Icon name="search" className="text-xl!" />
          <input
            aria-label="ابحث في المنصة"
            aria-expanded={showResults}
            aria-controls="header-search-results"
            value={query}
            type="search"
            placeholder="ابحث في الصفحات والمساقات…"
            className="min-h-10 w-full min-w-0 bg-transparent text-sm text-foreground placeholder:text-muted"
            onFocus={() => setActive(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(true);
            }}
          />
        </label>
        <div
          id="header-search-results"
          hidden={!showResults}
          className="absolute inset-x-0 top-full mt-2 rounded-lg border border-line bg-panel p-2 shadow-xl"
        >
          {matches.length ? (
            <ul aria-label="نتائج البحث">
              {matches.map(({ label, url }) => (
                <li key={url}>
                  <Link
                    className="block rounded-md px-3 py-2 text-sm hover:bg-raised focus-visible:bg-raised"
                    to={url}
                    onClick={() => {
                      setQuery('');
                      setActive(false);
                    }}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-2 text-sm text-muted" role="status">
              {allCourses.status === 'loading'
                ? 'جارٍ البحث…'
                : 'لا توجد نتائج مطابقة.'}
            </p>
          )}
        </div>
      </div>
      <div className="ms-auto flex items-center gap-2">
        {onOpenNotifications && (
          <button
            type="button"
            className={controlClass}
            aria-label={
              unreadCount ? 'التنبيهات، يوجد تنبيهات جديدة' : 'التنبيهات'
            }
            onClick={onOpenNotifications}
          >
            <Icon name="notifications" />
            {unreadCount > 0 && (
              <span className="absolute start-2 top-2 size-1.5 rounded-full bg-accent" />
            )}
          </button>
        )}
        {onOpenProfile && (
          <button
            type="button"
            className={controlClass}
            aria-label="قائمة الحساب"
            onClick={onOpenProfile}
          >
            <Icon name="person" />
          </button>
        )}
      </div>
    </header>
  );
}
