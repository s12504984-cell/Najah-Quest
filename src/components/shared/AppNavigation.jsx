import { useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { NAVIGATION } from '../../routes/navigation.js';
import { PAGE_IDS, pageUrl } from '../../routes/routes.js';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';

const sections = {
  main: 'الرئيسية',
  plan: 'التخطيط والدراسة',
  grow: 'النمو والتحديات',
  explore: 'استكشاف الحرم',
};
const mobile = {
  [PAGE_IDS.PAGE_DASHBOARD]: 'اللوحة',
  [PAGE_IDS.PAGE_SEMESTER_PLANNER]: 'الفصل',
  [PAGE_IDS.PAGE_EXAM_COUNTDOWN]: 'الامتحانات',
  [PAGE_IDS.PAGE_SKILL_TREE]: 'المهارات',
};

function NavigationLink({ entry, label, compact = false, onClick }) {
  return (
    <NavLink
      to={pageUrl(entry.pageId)}
      end
      onClick={onClick}
      className={({ isActive }) =>
        (compact
          ? 'flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-md px-0.5 text-center text-[.65rem] leading-tight'
          : 'flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold') +
        (isActive
          ? ' bg-brand/25 text-primary'
          : ' text-muted hover:bg-raised hover:text-foreground')
      }
    >
      <Icon
        name={entry.icon}
        className={compact ? 'text-[1.2rem]!' : 'text-[1.12rem]!'}
      />
      <span>{label}</span>
    </NavLink>
  );
}

export function AppNavigation({ mode = 'app' }) {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const [drawerPath, setDrawerPath] = useState(null);
  const showDrawer = drawerPath === pathname;
  const visibleMobile = NAVIGATION.filter((entry) => mobile[entry.pageId]);
  function closeDrawer() {
    setDrawerPath(null);
  }

  if (mode === 'public') {
    return (
      <nav aria-label="روابط المنصة" className="flex flex-wrap gap-1">
        {NAVIGATION.filter((entry) =>
          [
            PAGE_IDS.PAGE_HOME,
            PAGE_IDS.PAGE_STUDY_PLANNER,
            PAGE_IDS.PAGE_EXAM_COUNTDOWN,
            PAGE_IDS.PAGE_DECISION_SIMULATOR,
          ].includes(entry.pageId),
        ).map((entry) => (
          <NavigationLink
            key={entry.pageId}
            entry={entry}
            label={t(entry.labelKey)}
          />
        ))}
      </nav>
    );
  }

  return (
    <>
      <nav
        aria-label="التنقل الرئيسي"
        className="hidden space-y-5 px-3 py-5 lg:block"
      >
        {Object.entries(sections).map(([group, title]) => (
          <div key={group}>
            <p className="mb-1 px-3 text-xs text-muted">{title}</p>
            {NAVIGATION.filter((entry) => entry.group === group).map(
              (entry) => (
                <NavigationLink
                  key={entry.pageId}
                  entry={entry}
                  label={t(entry.labelKey)}
                />
              ),
            )}
          </div>
        ))}
      </nav>
      <nav
        aria-label="التنقل السريع"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-0.5 border-t border-line bg-inset/95 px-1 pt-1 pb-[max(.25rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
      >
        {visibleMobile.map((entry) => (
          <NavigationLink
            key={entry.pageId}
            entry={entry}
            label={mobile[entry.pageId]}
            compact
          />
        ))}
        <button
          type="button"
          onClick={() => setDrawerPath(pathname)}
          className="flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-md px-0.5 text-[.65rem] text-muted hover:bg-raised"
          aria-expanded={showDrawer}
        >
          <Icon name="menu" className="text-[1.2rem]!" />
          المزيد
        </button>
      </nav>
      <Dialog open={showDrawer} title="صفحات رحلة النجاح" onClose={closeDrawer}>
        <nav className="grid gap-1 sm:grid-cols-2" aria-label="كل الصفحات">
          {NAVIGATION.map((entry) => (
            <NavigationLink
              key={entry.pageId}
              entry={entry}
              label={t(entry.labelKey)}
              onClick={closeDrawer}
            />
          ))}
        </nav>
      </Dialog>
    </>
  );
}
