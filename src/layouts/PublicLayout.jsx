import { Outlet, useLocation, useNavigate } from 'react-router';
import { AppHeader } from '../components/shared/AppHeader.jsx';
import { AppNavigation } from '../components/shared/AppNavigation.jsx';
import { SiteFooter } from '../components/shared/SiteFooter.jsx';
import { RouteFocus } from '../components/shared/RouteFocus.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { PAGE_IDS, pageUrl } from '../routes/routes.js';

export function PublicLayout() {
  const { status } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  function openAccount() {
    if (status === 'signed-in')
      navigate(pageUrl(PAGE_IDS.PAGE_STUDENT_PROFILE));
    else
      navigate(
        pageUrl(PAGE_IDS.PAGE_HOME, {
          query: {
            dialog: 'signin',
            returnTo: pathname === '/' ? '' : pathname,
          },
        }),
      );
  }

  return (
    <div className="flex min-h-dvh min-w-0 flex-col">
      <AppHeader variant="public" onOpenProfile={openAccount} />
      <div className="mx-auto w-full max-w-[90rem] px-4 md:px-6 xl:px-8">
        <AppNavigation mode="public" />
      </div>
      <main id="main-content" className="min-w-0">
        <Outlet />
      </main>
      <SiteFooter />
      <RouteFocus />
    </div>
  );
}
