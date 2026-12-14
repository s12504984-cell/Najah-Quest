import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { Dialog } from '../../components/shared/Dialog.jsx';
import { PAGE_IDS, pageUrl, safeReturnUrl } from '../../routes/routes.js';
// SignInPicker — كومبوننت نافذة الدخول التجريبي داخل الرئيسية. يعرض الحسابات المتاحة ويستقبل مسار العودة وزر الإغلاق.
function SignInPicker({ returnTo, close }) {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const accounts = useResource('accounts', { filters: { active: true } });
  const [choice, setChoice] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const selected = choice || accounts.data?.[0]?.id || '';
  // handleSubmit — تعمل عند إرسال نموذج الدخول. تسجّل الحساب المختار، ثم تودّي المستخدم للمسار المطلوب أو لوحة التحكم.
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
// StepCard — كومبوننت بطاقة الخطوة في الرئيسية. يعرض رقم الخطوة وعنوانها ووصفها وصورتها.
function StepCard({ number, title, description, image }) {
  return (
    <div className="flex h-full flex-col rounded-2xl bg-[#171b27] p-5 text-right">
      <span className="text-4xl font-extrabold text-slate-400/30">
        {number}
      </span>

      <h3 className="mt-5 text-lg font-bold text-white">{title}</h3>

      <p className="mb-5 mt-2 text-sm leading-relaxed text-slate-300">
        {description}
      </p>

      <img
        src={image}
        alt=""
        loading="lazy"
        className="mt-auto aspect-video w-full rounded-xl object-cover"
      />
    </div>
  );
}

// HomePage — كومبوننت الصفحة الرئيسية. يعرض أقسام التعريف والميزات والخطوات ويفتح نافذة الدخول عند طلبها من الرابط.
function HomePage() {
  const { t } = useLanguage();
  const [query, setQuery] = useSearchParams();
  const infoDialog = useRef(null);
  const [info, setInfo] = useState({ title: '', text: '' });

  // openInfo — تحفظ عنوان ونص الإجابة عند الضغط على الأسئلة الشائعة، ثم تفتح نافذة الحوار.
  function openInfo(title, text) {
    setInfo({ title, text });
    infoDialog.current?.showModal();
  }

  return (
    <>
      <section className="hero1 bg-[#10131d] px-6 py-16 text-amber-50">
        <h1 className="text-center text-3xl font-extrabold md:text-5xl">
          أهلاً بكم في NAJAH QUEST{' '}
        </h1>

        <h1 className="mt-2 inline-block bg-linear-to-l from-violet-300 via-cyan-300 to-amber-400 bg-clip-text text-transparent">
          حول مسيرتك الجامعية الى مغمارة ملحمية{' '}
        </h1>

        <p className="mx-auto mt-6 max-w-3xl text-center leading-relaxed text-slate-300">
          {' '}
          ارتقِ بمسيرتك الأكاديمية في جامعة النجاح الوطنية. حوّل كل ساعة معتمدة
          إلى نقاط خبرة (XP) ملموسة، واجتز أصعب الامتحانات، وافتح شجرة المهارات
          لسوق العمل الحقيقي.
        </p>

        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            to={pageUrl(PAGE_IDS.PAGE_DASHBOARD)}
            className="cursor-pointer rounded-xl bg-linear-to-l from-violet-400 via-indigo-600 to-cyan-300 px-6 py-4 font-semibold text-white transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-violet-400/40"
          >
            دخول منصة المهام (HUD)
          </Link>
          <Link
            to={pageUrl(PAGE_IDS.PAGE_RESOURCES_HUB)}
            className="rounded-xl bg-slate-800 px-6 py-4 font-semibold text-white hover:text-sky-200"
          >
            استكشف موسوعة الجامعة
          </Link>
        </div>

        <div className="mx-auto mt-10 max-w-6xl rounded-3xl border-4 border-slate-600 bg-[#0e121e] p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#141824] p-4 text-right">
            <h2 className="text-xl font-bold">طارق للنجاح · مثال </h2>
            <p className="rounded bg-amber-400/15 px-2 py-1 text-xs text-amber-400">
              {' '}
              المستوى 07{' '}
            </p>
            <p className="mt-1 text-sm text-slate-400">
              {' '}
              بكالوريس هندسة حاسوب . الفصل الرابع{' '}
            </p>

            <div className="flex flex-wrap gap-5">
              <p>
                طاقة الصمود الفصلية{' '}
                <bdi className="block text-lg font-bold text-cyan-300">
                  88.4%
                </bdi>
              </p>
              <p>
                {' '}
                تصنيف المغامرة{' '}
                <bdi className="block text-lg font-bold text-amber-400">
                  الماسي III{' '}
                </bdi>
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-[#171b27] p-5 text-right">
              <h4 className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-cyan-300">
                المهمة النشطة{' '}
              </h4>
              <span className="rounded bg-cyan-300/15 px-2 py-1 text-cyan-400 font-black ">
                مواجهة الزعيم{' '}
              </span>
              <h3 className="font-bold text-white">
                حصار منتصف الفصل : الخوازرميات
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">
                إتقان خوارزميات اجتياز الرسوم والرجمة الديناميكية .{' '}
              </p>
              <div>
                <p className="text-cyan-300">
                  {' '}
                  الجهازية للنزال <bdi>74%</bdi>
                </p>

                <div
                  className="h-2 rounded-full bg-white/10"
                  role="progressbar"
                  aria-label="الجاهزية للنزال"
                  aria-valuenow={74}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="h-full w-[74%] rounded-full bg-linear-to-l from-cyan-300 to-violet-300" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#171b27] p-5 text-right">
              <h4 className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-300">
                قياس نقاط الخبرة{' '}
              </h4>
              <span className="rounded bg-cyan-300/15 px-2 py-1 text-amber-300 font-black">
                <bdi>350 XP+</bdi> يومياً
              </span>
              <h2 className="font-bold text-white">مكافأة المستوى الأسبوعي</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">
                3/5 وحدات مكتملة .أنهِ مختبرين لتفعيل مضافعة نقفاط الخبرة (Double
                xp )
              </p>
              <div className="mt-auto pt-4">
                <p className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1b202c] px-3 py-2 text-xs">
                  <span className="font-semibold text-slate-200">
                    🔥 سلسلة: 12 يومًا
                  </span>
                  <bdi className="font-bold text-amber-400">
                    2,450 / 3,000 XP
                  </bdi>
                </p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#171b27] p-5 text-right">
              <h4 className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-violet-300">
                فرع المهارات{' '}
              </h4>
              <span className="rounded bg-cyan-300/15 px-2 py-1 text-violet-300 font-black">
                {' '}
                ألامن السيراني{' '}
              </span>
              <h3 className="font-bold text-white">
                المستوى 3 : ألانظمة الموزوعة{' '}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">
                {' '}
                يفتح خانة مشروع التخرج المميز ورسالة توصية الأستاذ{' '}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {/*
 text-4xl  نص كبير
  font-extrabold نص غامق
   text-cyan-300 لون النص
*/}

          <div className="rounded-2xl bg-[#171b27] p-6 text-center">
            <h1 className="text-4xl font-extrabold text-cyan-300">
              12.4 ألف +{' '}
            </h1>
            <p className="mt-3 font-semibold text-white"> مغامر نشط</p>
            <small className="text-slate-400">
              {' '}
              عبر كليات جامعة النجاح ل11
            </small>
          </div>

          <div className="rounded-2xl bg-[#171b27] p-6 text-center">
            <h1 className="text-4xl font-extrabold text-amber-300">+450</h1>
            <p className="mt-3 font-semibold text-white">غارة طلابية مكتملة </p>
            <small className="text-slate-400">
              {' '}
              حلقات دراسية ومختبرات برمجية{' '}
            </small>
          </div>

          <div className="rounded-2xl bg-[#171b27] p-6 text-center">
            <h1 className="text-4xl font-extrabold text-violet-400">98%</h1>
            <p className="mt-3 font-semibold text-white">
              نسبة التخرج في الوقت الحالي{' '}
            </p>
            <small className="text-slate-400">
              التزام كامل بالخطط الاستراشادية{' '}
            </small>
          </div>
          <div className="rounded-2xl bg-[#171b27] p-6 text-center">
            <h1 className="text-4xl font-extrabold text-white">5/4.9</h1>
            <p className="mt-3 font-semibold text-white">تقيم الطلاب </p>
            <small className="text-slate-400">
              بمشاركو اكثر من 5,800 طالب وطالبة
            </small>
          </div>
        </div>
      </section>

      <section
        id="features"
        className="hero3 mx-auto max-w-6xl px-6 py-14 text-center"
      >
        <strong className="text-xs font-bold text-cyan-300">
          ألانظمة الاساسية
        </strong>

        <h2 className="mt-2 text-2xl font-extrabold text-white md:text-4xl">
          ترسانة أدوات مصممة للتفريق ألاكاديمي
        </h2>

        <p className="mx-auto mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">
          ودعاً لملفات الإكسل التقليدية ومجموعات واتساب العشوائية . يحول NAJAH
          QUEST كل متطلب في خطتك الدراسية إلى المسار لعب تفاعلي وواضح .
        </p>

        {/* الديف الكبير ل 5 ديفات صفحة 1 */}
        <div className="mt-8 grid grid-cols-1 gap-5 text-right lg:grid-cols-3">
          <div className="flex flex-col gap-3 rounded-2xl bg-[#171b27] p-5">
            <h3 className="text-lg font-bold text-white">
              مخطط الفصل التكتيكي
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              حوّل المواعيد النهائية للمساقات إلى مهام تحصد منها الغنائم ونقاط
              الخبرة . راقب عبء الساعات الأسبوعية وتجنب التراكم بذكاء .
            </p>
            <span className="mt-auto rounded-lg bg-[#1b202c] px-3 py-2 text-xs text-cyan-300">
              +XP 150 لكل تسليم مبكر لمشروع العملي
            </span>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl bg-[#171b27] p-5">
            <h3 className="text-lg font-bold text-white">
              غرفة حرب الامتحانات وموجهات الزعماء
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              مؤشرات عسكرية دقيقة للعد التنازلي لمواعيد الامتحانات النصفية
              والنهائية . غارات للمراجعة السريعة ومحاكاة نماذج الامتحانات
              السابقة
            </p>
            <span className="mt-auto rounded-lg bg-[#1b202c] px-3 py-2 text-xs text-rose-300">
              اقتراحات للمراجعة قبل الامتحان
            </span>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl bg-[#171b27] p-5">
            <h3 className="text-lg font-bold text-white">
              محاكي القرارات الأكاديمية
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              محاكاة تفاعلية لاختبار قرارت السحب والإضافة , اختيار المساقات
              الاختيارية , وتأثير عبء الساعات على معدلك التراكمي (GPA) .
            </p>
            <span className="mt-auto rounded-lg bg-[#1b202c] px-3 py-2 text-xs text-amber-300">
              توقع دقيق لسيناريوهات المعدل التراكمي
            </span>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl bg-[#171b27] p-5">
            <h3 className="text-lg font-bold text-white">
              شجرة مهارات تقمص الأدوار RPG
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              طوّر شجرة كفاءات متقدمة تشمل البرمجة , البحث العلمي , القيادة
              الطلابية , والشهادات المهنية العالمية المعتمدة لجامعة النجاح .
            </p>
            <span className="mt-auto rounded-lg bg-[#1b202c] px-3 py-2 text-xs text-violet-300">
              متابعة تقدمك في المهارات
            </span>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl bg-[#171b27] p-5 lg:rounded-e-none">
            <h3 className="text-lg font-bold text-white">
              لوحة صدارة النقابات الأكاديمة
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              تنافس مع زملائك في مختلف الكليات , وافتح أوسمة الشرف لكل الفصل ,
              وحقق مكانك في لوحة المتفوقين التجريبية
            </p>
            <span className="mt-auto rounded-lg bg-[#1b202c] px-3 py-2 text-xs text-amber-300">
              تابع الأوسمة والإنجازات المتاحة
            </span>
          </div>

          <div className="rounded-2xl bg-[#171b27] p-5 lg:-ms-5 lg:rounded-s-none">
            <h4 className="text-sm font-bold text-slate-200">
              ترتيب النقابات والكليات
            </h4>
            <span className="mt-1 block text-xs text-amber-300">
              الفئة الاولى <bdi>TIER 1</bdi>
            </span>

            <ol className="mt-3 list-inside list-decimal space-y-2 text-xs leading-relaxed text-slate-300">
              <li className="rounded-lg bg-[#242938] p-2">
                صقور الأمن السيبراني (الهندسة ){' '}
                <bdi className="text-cyan-300">84,120 XP</bdi>
              </li>
              <li className="rounded-lg bg-[#1b202c] p-2">
                صقور الأمن السيبراني (الهندسة ){' '}
                <bdi className="text-cyan-300">79,450 XP</bdi>
              </li>
              <li className="rounded-lg bg-[#1b202c] p-2">
                حماة النبض (الطب وعلوم الصحة ){' '}
                <bdi className="text-cyan-300">76,900 XP</bdi>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className="steps mx-auto max-w-6xl px-6 py-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold text-violet-300">
            انطلاقة سرريعة وسلسة
          </p>

          <h2 className="mt-2 text-2xl font-extrabold text-white md:text-4xl">
            ثلاث خطوات لارتقاء رتبتك ألاكدمية
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            ابدأ فصلك الدراسي بوضوح تام , يتكامل نظام NAJAH QUEST مع تخصصك
            وجدولك الأكاديمي وطموحاتك الشخصية في أقل من دقيقتين
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <StepCard
            number="01"
            title="شكًل شخصيتك الأكادمية"
            description="اختر كليتك، تخصصك، وأهدافك للفصل الحالي."
            image="/images/step-01.jpg"
          />

          <StepCard
            number="02"
            title="نفّذ المهام والغارات اليومية"
            description="راجع المحاضرات، وسلّم مشاريع المختبر في موعدها، وادرس بجلسات تركيز بومودورو لجمع نقاط XP والحفاظ على سلسلتك."
            image="/images/step-02.jpg"
          />

          <StepCard
            number="03"
            title="ارتقِ بالمستوى وافتح مستقبلك"
            description="تابع إنجازاتك ونقاط خبرتك، وشوف المهارات اللي تقدمت فيها خلال الفصل."
            image="/images/step-03.jpg"
          />
        </div>
      </section>

      <section className="testimonial mx-auto my-10 flex max-w-5xl flex-col gap-5 rounded-2xl border border-white/5 bg-[#171b27] p-6 text-right sm:flex-row sm:items-center">
        <img
          src="/images/noor-profile.png"
          alt="نور الخطيب"
          className="size-18 shrink-0 rounded-xl border border-cyan-300/40 object-cover"
        />

        <div>
          <h2 className="text-xs font-bold text-cyan-300">
            قصة بطل من قلب الحرم الجامعي · مثال توضيحي
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-200">
            "منصة NAJAH QUEST حوّلت فترات ضغط الامتحانات والواجبات إلى سباق ممتع
            ومنظم مع زملائي في الدفعة. للمرة الأولى أحافظ على معدل تراكمي مرتفع
            بدون الشعور بالإرهاق الدراسي المعتاد."
          </p>

          <div className="mt-4">
            <strong className="text-sm text-violet-300">نور الخطيب</strong>
            <p className="mt-1 text-xs text-slate-400">
              طالب هندسة حاسوب في السنة الراعبة . نقابة صقور الأمن السيبراني
            </p>
          </div>
        </div>
      </section>

      <section
        id="faq"
        className="signup mx-auto my-14 max-w-6xl rounded-3xl bg-linear-to-l from-[#322c4e] via-[#222735] to-[#124654] px-6 py-10 text-center sm:py-12"
      >
        <h1 className="mx-auto mt-4 max-w-2xl text-2xl font-extrabold text-white sm:text-4xl">
          هل أنت مستعد لتسجيل تصنيفك وتحدي الصدارة؟
        </h1>

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() =>
              openInfo(
                'الأسئلة الشائعة',
                ' كيف أبدأ؟ افتح منصة المهام واختر حسابًا تجريبيًا عند توفره في حال توفر وحظا سعيداً. ',
              )
            }
            className="cursor-pointer rounded-xl bg-white/10 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/15"
          >
            الأسئلة الشائعة حول المنصة
          </button>
        </div>
      </section>

      <section className="site_foter bg-[#0c101a] px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 rounded-2xl bg-[#111521] p-6 md:flex-row md:items-center md:justify-between">
          <div>
            <strong className="text-lg font-extrabold text-white">
              NAJAH QUEST
            </strong>
            <p className="mt-1 text-xs font-bold text-cyan-300">
              رحلتك الجامعية تبدأ من هنا
            </p>
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-200">
            <li>
              <a href="#features" className="hover:text-cyan-300">
                الميزات
              </a>
            </li>
            <li>
              <Link
                to={pageUrl(PAGE_IDS.PAGE_SKILL_TREE)}
                className="hover:text-cyan-300"
              >
                {t('navigation.skillTree')}
              </Link>
            </li>
            <li>
              <Link
                to={pageUrl(PAGE_IDS.PAGE_ACHIEVEMENTS)}
                className="hover:text-cyan-300"
              >
                {t('navigation.achievements')}
              </Link>
            </li>
          </ul>
        </div>

        <div className="mx-auto mt-6 flex max-w-6xl flex-col gap-3 text-xs text-slate-400 md:flex-row md:items-center md:justify-between">
          <small className="text-xs">
            NAJAH QUEST 2025 . مبادرة أكادمية لجامعة النجاح الوطنية . كافة
            الحقوق محفوظة.
            <br></br>
            <strong> بإشراف Dr.Amgad , Dr.Yanail</strong>
          </small>
        </div>
      </section>
      <dialog
        ref={infoDialog}
        aria-labelledby="home-info-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-[#171b27] p-6 text-right text-white backdrop:bg-black/60"
      >
        <h2 id="home-info-title" className="text-xl font-bold text-cyan-300">
          {info.title}
        </h2>
        <p className="mt-3 text-slate-300">{info.text}</p>
        <form method="dialog" className="mt-5">
          <button type="submit" className="rounded-lg bg-slate-700 px-4 py-2">
            إغلاق
          </button>
        </form>
      </dialog>
      {/* الرابط المحمي يطلب اختيار حساب، ثم يرجع للصفحة المطلوبة. */}
      {query.get('dialog') === 'signin' && (
        <SignInPicker
          returnTo={query.get('returnTo')}
          close={() => setQuery({}, { replace: true })}
        />
      )}
    </>
  );
}

export default HomePage;
