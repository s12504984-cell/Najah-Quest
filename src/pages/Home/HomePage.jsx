import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { Dialog } from '../../components/shared/Dialog.jsx';
import { Icon } from '../../components/shared/Icon.jsx';
import { PageContainer } from '../../components/shared/PageContainer.jsx';
import {
  PAGE_IDS,
  ROUTES,
  pageUrl,
  safeReturnUrl,
} from '../../routes/routes.js';

const shortcuts = [
  {
    id: PAGE_IDS.PAGE_STUDY_PLANNER,
    icon: 'menu_book',
    description: 'خطط لجلساتك وتابع وقت التركيز.',
  },
  {
    id: PAGE_IDS.PAGE_EXAM_COUNTDOWN,
    icon: 'timer',
    description: 'نظّم امتحاناتك وتابع جاهزيتك.',
  },
  {
    id: PAGE_IDS.PAGE_DECISION_SIMULATOR,
    query: { mode: 'grades' },
    icon: 'neurology',
    description: 'جرّب قراراتك واحسب معدلك المتوقع.',
  },
];

function SignInPicker({ returnTo, close }) {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const accounts = useResource('accounts', { filters: { active: true } });
  const [choice, setChoice] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const selected = choice || accounts.data?.[0]?.id || '';

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending || !selected) return;
    setPending(true);
    setError('');
    try {
      await signIn(selected);
      navigate(safeReturnUrl(returnTo) || pageUrl(PAGE_IDS.PAGE_DASHBOARD), {
        replace: true,
      });
    } catch (error) {
      setError(error.message || 'تعذّر تسجيل الدخول.');
      setPending(false);
    }
  }

  return (
    <Dialog open title="الدخول التجريبي" onClose={pending ? undefined : close}>
      <p className="mb-3 text-sm text-muted">
        اختر حسابًا خياليًا لاستعراض بيانات المشروع.
      </p>
      <AsyncState
        status={accounts.status}
        message={
          accounts.status === 'empty' ? 'لا توجد حسابات تجريبية متاحة.' : ''
        }
        onRetry={accounts.reload}
      />
      {accounts.data?.length > 0 && (
        <form className="grid gap-3" onSubmit={handleSubmit}>
          <label htmlFor="demo-account" className="text-sm font-bold">
            الحساب التجريبي
          </label>
          <select
            id="demo-account"
            className="field-control"
            value={selected}
            onChange={(event) => setChoice(event.target.value)}
            disabled={pending}
          >
            {accounts.data.map((account) => (
              <option key={account.id} value={account.id}>
                {account.displayName.ar}
              </option>
            ))}
          </select>
          {error && (
            <p role="alert" className="text-sm text-rose-200">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="btn-primary justify-self-start"
            disabled={pending}
          >
            {pending ? 'جارٍ تسجيل الدخول…' : 'دخول'}
          </button>
        </form>
      )}
    </Dialog>
  );
}

export default function HomePage() {
  const [query, setQuery] = useSearchParams();
  const { status } = useAuth();
  const { t } = useLanguage();
  const open = query.get('dialog') === 'signin';
  const destination =
    status === 'signed-in' ? PAGE_IDS.PAGE_STUDY_PLANNER : PAGE_IDS.PAGE_HOME;

  return (
    <PageContainer
      title="رحلة النجاح"
      subtitle="مدخل المشروع التجريبي إلى أدوات الدراسة والامتحانات والقرارات الأكاديمية."
    >
      <div className="mb-7 flex flex-wrap items-center gap-3">
        <Link
          className="btn-primary"
          to={pageUrl(destination, {
            query: {
              dialog: 'signin',
              returnTo: pageUrl(PAGE_IDS.PAGE_STUDY_PLANNER),
            },
          })}
        >
          <Icon name="arrow_back" />
          {status === 'signed-in'
            ? 'افتح مخطط الدراسة'
            : 'ابدأ بالحساب التجريبي'}
        </Link>
      </div>
      <section id="features" className="grid gap-3 md:grid-cols-3">
        {shortcuts.map(({ id, icon, description, query }) => (
          <Link
            key={id}
            to={pageUrl(id, { query })}
            className="min-w-0 rounded-xl border border-line bg-panel p-5 hover:border-primary"
          >
            <Icon name={icon} className="mb-2 text-accent" />
            <h2 className="font-bold">{t(ROUTES[id].titleKey)}</h2>
            <p className="mt-2 text-sm text-muted">{description}</p>
          </Link>
        ))}
      </section>
      <section id="faq" className="mt-7">
        <details className="rounded-xl border border-line bg-panel p-4">
          <summary className="cursor-pointer font-bold">
            كيف أجرب المنصة؟
          </summary>
          <p className="mt-2 text-sm text-muted">
            اختر أحد الحسابات الخيالية. تُحفظ التغييرات في خادم المشروع المحلي.
          </p>
        </details>
      </section>
      {open && (
        <SignInPicker
          returnTo={query.get('returnTo')}
          close={() => setQuery({}, { replace: true })}
        />
      )}
    </PageContainer>
  );
}
