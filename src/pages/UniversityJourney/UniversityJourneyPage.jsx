import { useState } from 'react';
const years = [
    { id: 1, title: 'السنة الأولى', subtitle: 'أصول المنطق البرمجي', icon: '✦', credits: 33, total: 33, status: 'مكتمل' },
    { id: 2, title: 'السنة الثانية', subtitle: 'بوتقة النواة الأساسية', icon: '↗', credits: 44, total: 68, status: 'قيد الإنجاز' },
    { id: 3, title: 'السنة الثالثة', subtitle: 'بوابة التخصص والأنظمة', icon: '▣', credits: 0, total: 33, status: 'مقفلة' },
    { id: 4, title: 'السنة الرابعة', subtitle: 'مشروع التخرج المتقدم', icon: '▣', credits: 0, total: 30, status: 'مقفلة' },
];
const terms = [
    { id: 'fall-2022', year: 1, title: 'الفصل الأول (خريف 2022) — اليقظة الأكاديمية', credits: 16, status: 'مكتمل', courses: [] },
    { id: 'spring-2023', year: 1, title: 'الفصل الثاني (ربيع 2023) — صياغة الخوارزميات', credits: 17, status: 'مكتمل', courses: [] },
    { id: 'fall-2024', year: 2, title: 'الفصل الحالي (خريف 2024) — بوتقة النواة الأساسية', credits: 18, status: 'نشط حاليًا', courses: [
            { code: 'COMP231', name: 'هياكل البيانات والخوارزميات', status: 'قيد الدراسة' },
            { code: 'COMP241', name: 'عمارة الحاسوب والمايكروبروسيسور', status: 'مسجّل' },
            { code: 'COMP250', name: 'أنظمة قواعد البيانات', status: 'قيد الدراسة' },
            { code: 'COMP262', name: 'أنظمة لينكس وبرمجة الشل', status: 'مسجّل' },
        ] },
];
const requiredCredits = 132;
const completedCredits = 77;
const progress = completedCredits / requiredCredits * 100;
const panel = 'rounded-2xl border border-white/5 bg-[#171b27] p-5';
const progressClass = 'h-2 w-full accent-cyan-300';
const linkClass = 'inline-block rounded-lg bg-violet-300 px-4 py-2 text-sm font-bold text-violet-950 hover:bg-violet-200';
export default function UniversityJourneyPage() {
    const [selectedYear, setSelectedYear] = useState(2);
    const [openTerm, setOpenTerm] = useState('fall-2024');
    const year = years.find((item) => item.id === selectedYear);
    const visibleTerms = terms.filter((term) => term.year === selectedYear);
    const yearProgress = year ? year.credits / year.total * 100 : 0;
    function selectYear(id) {
        setSelectedYear(id);
        const firstTerm = terms.find((term) => term.year === id);
        setOpenTerm(firstTerm ? firstTerm.id : null);
    }
    function selectTerm(id) {
        setOpenTerm(openTerm === id ? null : id);
    }
    return (<div dir="rtl" className="min-h-screen bg-[#10131d] px-4 py-8 text-right text-slate-100 md:px-7">
            <div className="mx-auto max-w-6xl space-y-5">
                <header className="grid gap-5 rounded-2xl border border-white/5 bg-linear-to-l from-[#1b2836] via-[#171b27] to-[#242333] p-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:items-center">
                    <div>
                        <p className="mb-2 text-xs font-bold text-cyan-300">حملة المسار الأكاديمي • بيانات تجريبية</p>
                        <h1 className="text-2xl font-extrabold md:text-4xl">مسيرة التخرج // الملحمة الأكاديمية</h1>
                        <p className="mt-2 text-sm leading-relaxed text-slate-300">تتبّع مسارك الأكاديمي من السنة الأولى إلى التخرج في علوم الحاسوب.</p>
                    </div>
                    <div className="rounded-xl bg-[#171b27] p-4">
                        <p className="mb-2 flex justify-between gap-2 text-xs text-slate-400">
                            تزامن الدرجة الإجمالي
                            <bdi className="font-bold text-cyan-300">{progress.toFixed(1)}%</bdi>
                        </p>
                        <progress className={progressClass} value={completedCredits} max={requiredCredits} aria-label="تقدم التخرج"/>
                        <p className="mt-2 text-xs text-slate-300"><bdi>{completedCredits} / {requiredCredits}</bdi> ساعة معتمدة</p>
                    </div>
                </header>

                <section className={panel}>
                    <h2 className="font-bold">المحطة القادمة: بوابة التخصص <span className="text-cyan-300">(90 ساعة معتمدة)</span></h2>
                    <p className="mt-2 text-sm text-slate-400">متبقي <bdi className="font-bold text-amber-300">{90 - completedCredits}</bdi> ساعة للوصول للمحطة التالية.</p>
                </section>

                <section id="degree-map" className="rounded-2xl border border-white/5 bg-[#0c101a] p-5">
                    <h2 className="text-lg font-bold">خريطة حملة العوالم الأكاديمية</h2>
                    <p className="mt-1 text-sm text-slate-400">اكبس على السنة عشان تشوف الفصول المتاحة للعرض.</p>
                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                        {years.map((item) => (<button key={item.id} type="button" aria-pressed={selectedYear === item.id} onClick={() => selectYear(item.id)} className={'rounded-xl border p-3 text-center ' + (selectedYear === item.id ? 'border-cyan-300 bg-cyan-300/10 text-cyan-300' : 'border-white/10 bg-[#171b27] hover:border-cyan-300/50')}>
                                <span aria-hidden="true" className="block text-2xl">{item.icon}</span>
                                <strong className="mt-1 block text-sm">{item.title}</strong>
                                <span className="mt-1 block text-xs text-slate-300">{item.subtitle}</span>
                                <small className="mt-2 block text-slate-400">{item.status}</small>
                            </button>))}
                        <div className="rounded-xl border border-amber-300/20 bg-[#171b27] p-3 text-center text-amber-300">
                            <span aria-hidden="true" className="block text-2xl">☆</span>
                            <strong className="mt-1 block text-sm">التخرج النهائي</strong>
                            <small className="mt-2 block text-slate-400">{requiredCredits} ساعة إجمالية</small>
                        </div>
                    </div>
                </section>

                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    <section id="transcript" className={panel}>
                        <p className="text-xs font-bold text-violet-300">المحطة المحددة • بيانات تجريبية</p>
                        <h2 className="mt-2 text-xl font-extrabold">{year?.title}: {year?.subtitle}</h2>
                        <p className="mt-2 text-sm text-slate-400">إنجاز المستوى <bdi className="font-bold text-cyan-300">{yearProgress.toFixed(1)}%</bdi></p>

                        <div className="mt-5 space-y-3">
                            {visibleTerms.length === 0 && <p className="rounded-lg bg-[#111521] p-4 text-sm text-slate-400">الفصول المستقبلية مقفلة، وبيانات مساقاتها التجريبية لسه مش متوفرة.</p>}
                            {visibleTerms.map((term) => (<div key={term.id} className="rounded-xl border border-white/5 bg-[#111521] p-3">
                                    <button type="button" aria-expanded={openTerm === term.id} aria-controls={'term-' + term.id} className="flex w-full flex-wrap items-center justify-between gap-2 text-right hover:text-cyan-300" onClick={() => selectTerm(term.id)}>
                                        <strong className="text-sm">{term.title}</strong>
                                        <span className="rounded bg-cyan-300/10 px-2 py-1 text-xs text-cyan-300">{term.status} • {term.credits} ساعة</span>
                                    </button>
                                    <div id={'term-' + term.id} hidden={openTerm !== term.id}>
                                        {term.courses.length === 0 ? (<p className="mt-3 text-xs text-slate-400">هذا الفصل مكتمل. تفاصيل المساقات مش مرفقة ببيانات المعاينة.</p>) : (<ul className="mt-3 grid gap-2 sm:grid-cols-2">
                                                {term.courses.map((course) => (<li key={course.code} className="rounded-lg bg-[#202434] p-3 text-xs">
                                                        <p className="font-semibold">{course.name} <bdi>({course.code})</bdi></p>
                                                        <p className="mt-1 text-slate-400">{course.status}</p>
                                                        {course.code === 'COMP231' && (<a className="mt-2 inline-block text-cyan-300 hover:underline" href="/exams/countdown?examId=exam-comp231-mid#war-room">عرض الامتحان</a>)}
                                                    </li>))}
                                            </ul>)}
                                    </div>
                                </div>))}
                        </div>
                    </section>

                    <aside className="space-y-4">
                        <section className={panel}>
                            <h2 className="text-lg font-extrabold">إحصائيات تقدم الدرجة العلمية</h2>
                            <p className="mt-2 text-sm text-slate-400">الساعات المعتمدة المقطوعة من إجمالي خطة العرض.</p>
                            <progress className={'mt-3 ' + progressClass} value={completedCredits} max={requiredCredits} aria-label="الساعات المقطوعة"/>
                            <dl className="mt-4 space-y-2 text-sm">
                                <div className="flex justify-between gap-2"><dt>الساعات المنجزة</dt><dd className="text-cyan-300">{completedCredits} ساعة</dd></div>
                                <div className="flex justify-between gap-2"><dt>المتبقي للتخرج</dt><dd className="text-amber-300">{requiredCredits - completedCredits} ساعة</dd></div>
                                <div className="flex justify-between gap-2"><dt>المعدل التراكمي</dt><dd className="text-violet-300"><bdi>3.82 / 4.00</bdi></dd></div>
                            </dl>
                        </section>
                        <section className={panel}>
                            <h2 className="text-lg font-extrabold">المواد الاختيارية</h2>
                            <p className="mt-2 text-sm leading-relaxed text-slate-400">جرّب أثر اختيار المواد على سيناريو المعدل التجريبي.</p>
                            <a href="/simulator?mode=grades" className={'mt-4 ' + linkClass}>محاكاة سيناريوهات ومسارات المواد الاختيارية</a>
                        </section>
                    </aside>
                </div>
            </div>
        </div>);
}
