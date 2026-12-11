import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { AppHeader, BrandLink } from '../components/shared/AppHeader.jsx';
import { AppNavigation } from '../components/shared/AppNavigation.jsx';
import { NotificationsPanel } from '../components/shared/NotificationsPanel.jsx';
import { Dialog } from '../components/shared/Dialog.jsx';
import { Icon } from '../components/shared/Icon.jsx';
import { RouteFocus } from '../components/shared/RouteFocus.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useResource } from '../hooks/useResource.js';
import { PAGE_IDS, pageUrl } from '../routes/routes.js';
import { notifications } from '../services/resources.js';
import { calculateXp } from '../utils/calculations.js';

export function AppLayout() {
  const { session, signOut } = useAuth();
  const { pathname } = useLocation();
  const [overlay, setOverlay] = useState(null);
  const { userId } = session;
  const account = useResource('accounts', { id: userId });
  const profile = useResource('profiles', { id: userId });
  const attendance = useResource('attendance', { filters: { userId } });
  const claims = useResource('claims', { filters: { userId } });
  const notices = useResource('notifications', { filters: { userId } });
  const items = [...(notices.data ?? [])].sort((a, b) =>
    String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')),
  );
  const currentOverlay = overlay?.pathname === pathname ? overlay.type : null;
  const name =
    profile.data?.displayNameOverride ||
    account.data?.displayName?.ar ||
    'طالب تجريبي';
  const xp =
    profile.data && claims.data && attendance.data
      ? calculateXp({
          baseXp: profile.data.baseXp,
          claims: claims.data,
          attendance: attendance.data,
          skillDelta: profile.data.skillState?.xpDelta,
        })
      : null;

  function signOutAndGoHome() {
    setOverlay(null);
    signOut();
    window.location.replace(pageUrl(PAGE_IDS.PAGE_HOME));
  }

  return (
    <div className="grid min-h-dvh min-w-0 grid-cols-[minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="min-w-0 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:border-e lg:border-line/50 lg:bg-inset">
        <div className="hidden min-h-17 items-center border-b border-line/45 px-4 lg:flex">
          <BrandLink />
        </div>
        <AppNavigation />
        <div className="mx-3 mt-auto mb-3 hidden items-center gap-2 rounded-xl border border-line/65 bg-panel p-3 lg:flex">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/25 text-primary">
            <Icon name="person" />
          </span>
          <div className="min-w-0">
            <bdi className="block truncate text-sm font-bold">{name}</bdi>
            {xp !== null && (
              <span className="text-xs text-accent">
                {xp.toLocaleString('ar-PS')} نقطة خبرة
              </span>
            )}
          </div>
        </div>
      </aside>
      <div className="min-w-0 pb-16 lg:pb-0">
        <AppHeader
          unreadCount={items.filter((item) => !item.readAt).length}
          onOpenNotifications={() =>
            setOverlay({ type: 'notifications', pathname })
          }
          onOpenProfile={() => setOverlay({ type: 'profile', pathname })}
        />
        <main id="main-content" className="min-w-0">
          <Outlet />
        </main>
      </div>
      <RouteFocus />
      <NotificationsPanel
        open={currentOverlay === 'notifications'}
        items={items}
        status={notices.status}
        onRead={(id) =>
          notifications.patch(id, { readAt: new Date().toISOString() })
        }
        onRetry={notices.reload}
        onClose={() => setOverlay(null)}
      />
      <Dialog
        open={currentOverlay === 'profile'}
        title="الحساب التجريبي"
        onClose={() => setOverlay(null)}
      >
        <bdi className="block font-bold">{name}</bdi>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to={pageUrl(PAGE_IDS.PAGE_STUDENT_PROFILE)}
            className="btn-secondary"
            onClick={() => setOverlay(null)}
          >
            الملف الشخصي
          </Link>
          <button
            type="button"
            className="btn-danger"
            onClick={signOutAndGoHome}
          >
            تسجيل الخروج
          </button>
        </div>
      </Dialog>
    </div>
  );
}
