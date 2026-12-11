import { Navigate, Outlet, useLocation } from 'react-router';
import { AsyncState } from '../components/shared/AsyncState.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { PAGE_IDS, pageUrl } from './routes.js';

export function RequireSession() {
  const { status } = useAuth();
  const { pathname, search, hash } = useLocation();

  if (status === 'signed-in') return <Outlet />;
  if (status === 'guest') {
    return (
      <Navigate
        replace
        to={pageUrl(PAGE_IDS.PAGE_HOME, {
          query: { dialog: 'signin', returnTo: pathname + search + hash },
        })}
      />
    );
  }
  return (
    <main className="mx-auto grid min-h-dvh max-w-lg place-content-center p-4">
      <AsyncState
        status={status === 'error' ? 'error' : 'loading'}
        message={
          status === 'error'
            ? 'تعذّر استعادة الجلسة التجريبية.'
            : 'جارٍ التحقق من الجلسة…'
        }
        onRetry={() => window.location.reload()}
      />
    </main>
  );
}
