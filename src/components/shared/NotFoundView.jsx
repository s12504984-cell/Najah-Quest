import { Link, useLocation } from 'react-router';
import { PageContainer } from './PageContainer.jsx';

export function NotFoundView() {
  const { pathname } = useLocation();
  return (
    <PageContainer title="الصفحة غير موجودة">
      <p className="mb-4 text-muted">
        لم نجد المسار <bdi className="break-all">{pathname}</bdi>.
      </p>
      <Link className="btn-primary" to="/">
        العودة للرئيسية
      </Link>
    </PageContainer>
  );
}
