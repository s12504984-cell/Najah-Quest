import { useLanguage } from '../../context/LanguageContext.jsx';
import { ROUTES } from '../../routes/routes.js';
import { SECTION_LABELS } from '../../routes/routeSections.js';
import { PageContainer } from './PageContainer.jsx';
import { Panel } from './Panel.jsx';

export function RoutePlaceholder({ pageId }) {
  const { t } = useLanguage();
  const route = ROUTES[pageId];
  return (
    <PageContainer
      title={t(route.titleKey)}
      subtitle="صفحة مؤقتة في الهيكل المشترك بانتظار دمج عمل الفريق."
    >
      <Panel>
        <p className="text-muted">مسار الصفحة متاح لاختبار الروابط.</p>
        {route.sectionIds.map((id) => (
          <h2 key={id} id={id} tabIndex={-1} className="mt-4 font-bold">
            {SECTION_LABELS[id]}
          </h2>
        ))}
      </Panel>
    </PageContainer>
  );
}
