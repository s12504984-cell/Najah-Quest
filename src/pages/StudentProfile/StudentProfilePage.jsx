import { useState } from 'react';
const majors = [
    'كلية تكنولوجيا المعلومات — علم الحاسوب',
    'كلية تكنولوجيا المعلومات — هندسة الحاسوب',
];
const years = ['سنة 1', 'سنة 2', 'سنة 3', 'سنة 4', 'تخرج'];
const roles = [
    ['أديب سايبراني', 'كشف التسلل الرقمي وتحصين الخوادم وتشفير الشبكات', '⌨'],
    ['ساحر الخوارزميات', 'تقليص التعقيد الزمني وحل المسابقات البرمجية التنافسية', '✦'],
    ['فارس التطوير المتكامل', 'بناء البنية التحتية المرنة للويب والتطبيقات القوية', '◇'],
    ['مهندس الذكاء الاصطناعي', 'طوبولوجيا الشبكات العصبية العميقة وخطوط معالجة المتجهات', '◎'],
];
const topics = [
    'هياكل البيانات والخوارزميات', 'الدفاع السيبراني والتحقيق الرقمي',
    'الأنظمة السحابية والـDevOps', 'تعلم الآلة ومعالجة اللغات',
    'البرمجة التنافسية (ICPC)', 'تصميم تجربة المستخدم UI/UX',
];
const avatars = ['أديب سايبراني', 'عدّاء الشبكات', 'متحكم النظم', 'نيو كوانتم'];
const avatarSymbols = ['◈', '⌁', '⬡', '✦'];
const skills = [
    ['التحليل الخوارزمي', 92], ['هندسة النظم والشبكات', 88],
    ['التعاون الجماعي والتواصل', 84], ['حل المشكلات المعقدة', 95],
];
const initialProfile = {
    name: 'طارق النجاح',
    major: majors[0],
    year: years[1],
    role: roles[0][0],
    interests: topics.slice(0, 4),
    goal: 3.5,
    avatar: avatars[0],
    visible: false,
};
const panel = 'rounded-2xl border border-white/5 bg-[#171b27] p-4 sm:p-6';
const field = 'mt-2 w-full rounded-lg border border-slate-600 bg-[#202434] px-3 py-2 text-sm text-slate-100 focus:border-cyan-300 focus:outline-none';
const button = 'rounded-lg bg-[#242839] px-3 py-2 text-sm hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-cyan-300';
const primary = 'rounded-xl bg-linear-to-l from-violet-300 to-cyan-300 px-5 py-3 font-bold text-slate-950 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-cyan-300';
function StatCard({ title, value, note, icon, color }) {
    return (<div className="flex min-w-0 items-center gap-3 rounded-xl border border-white/5 bg-[#171b27] p-4">
            <span aria-hidden="true" className={'rounded-lg bg-white/5 p-2 text-xl ' + color}>{icon}</span>
            <div>
                <p className="text-xs text-slate-400">{title}</p>
                <strong className={'block text-xl ' + color}><bdi>{value}</bdi></strong>
                <p className="text-xs text-slate-300">{note}</p>
            </div>
        </div>);
}
export default function StudentProfilePage() {
    const [draft, setDraft] = useState(initialProfile);
    const [saved, setSaved] = useState(initialProfile);
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState('');
    function updateProfile(patch) {
        setDraft({ ...draft, ...patch });
        setMessage('');
    }
    function toggleInterest(topic) {
        updateProfile({
            interests: draft.interests.includes(topic)
                ? draft.interests.filter((item) => item !== topic)
                : [...draft.interests, topic],
        });
    }
    function handleSave() {
        if (!draft.name.trim()) {
            setMessage('اكتب اسم العرض قبل الحفظ.');
            return;
        }
        const profile = { ...draft, name: draft.name.trim() };
        setDraft(profile);
        setSaved(profile);
        setEditing(false);
        setMessage('تم حفظ التعديلات لهذه المعاينة.');
    }
    function startEditing() {
        setEditing(true);
        setMessage('');
    }
    function cancelEditing() {
        setDraft(saved);
        setEditing(false);
        setMessage('');
    }
    return (<div dir="rtl" className="min-h-screen bg-[#10131d] px-4 py-6 text-right text-slate-100 sm:px-8">
            <div className="mx-auto max-w-6xl">
                <header className="border-b border-white/5 pb-4 text-sm text-slate-400">
                    <span className="font-bold text-cyan-300">NAJAH TELEMETRY V2.4</span>
                    <span className="mx-2">•</span>
                    <span>الملف الأكاديمي التجريبي</span>
                </header>

                <div className="my-8 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold sm:text-4xl">ملف الطالب // بطاقة البطل الأكاديمي</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                            قم بترقية بياناتك الجامعية، وتحديد تخصصك الأكاديمي، وتخصيص بطاقة الهولوغرام الخاصة بك.
                        </p>
                    </div>
                    <p className="rounded-lg bg-cyan-300/10 px-3 py-2 text-xs text-cyan-300">الفصل الأول 2024 / 2025</p>
                </div>

                <section aria-label="ملخص الأرقام الأكاديمية" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard title="المعدل التراكمي" value="3.82" note="امتياز مع مرتبة الشرف" icon="◇" color="text-cyan-300"/>
                    <StatCard title="الساعات المقطوعة" value="77 / 132" note="ساعة معتمدة منجزة" icon="⌛" color="text-violet-300"/>
                    <StatCard title="إجمالي نقاط الخبرة" value="14,250" note="نقطة XP مكتسبة" icon="☆" color="text-amber-300"/>
                    <StatCard title="الترتيب على الكلية" value="#14" note="ضمن أعلى 2.4%" icon="▥" color="text-cyan-300"/>
                </section>

                <div className="mt-8 grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                    <div className="space-y-5">
                        <section id="settings" className={panel}>
                            <h2 className="text-lg font-extrabold">بيانات الطالب الجامعية</h2>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <label className="text-xs text-slate-300">
                                    اسم العرض
                                    <input className={field} value={draft.name} maxLength={80} disabled={!editing} onChange={(event) => updateProfile({ name: event.target.value })}/>
                                </label>
                                <label className="text-xs text-slate-300">
                                    الرقم الجامعي التجريبي
                                    <input dir="ltr" className={field} value="DEMO-12014920" readOnly/>
                                </label>
                            </div>
                            <label className="mt-4 block text-xs text-slate-300">
                                الكلية والتخصص الأكاديمي
                                <select className={field} value={draft.major} disabled={!editing} onChange={(event) => updateProfile({ major: event.target.value })}>
                                    {majors.map((major) => <option key={major}>{major}</option>)}
                                </select>
                            </label>
                            <p className="mb-2 mt-4 text-xs text-slate-400">المستوى الدراسي</p>
                            <div className="flex flex-wrap gap-2">
                                {years.map((year) => (<button key={year} type="button" aria-pressed={draft.year === year} disabled={!editing} className={draft.year === year ? button + ' bg-violet-300! text-violet-950' : button} onClick={() => updateProfile({ year })}>{year}</button>))}
                            </div>
                        </section>

                        <section className={panel}>
                            <h2 className="text-lg font-extrabold">فئة البطل والتخصص السيبراني</h2>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                {roles.map(([role, description, icon]) => (<button key={role} type="button" aria-pressed={draft.role === role} disabled={!editing} className={'rounded-xl border p-4 text-right ' + (draft.role === role ? 'border-cyan-300/40 bg-cyan-300/10' : 'border-transparent bg-[#1b202d]')} onClick={() => updateProfile({ role })}>
                                        <span aria-hidden="true" className="block text-xl text-cyan-300">{icon}</span>
                                        <strong className="mt-2 block text-sm">{role}</strong>
                                        <span className="mt-1 block text-xs leading-relaxed text-slate-400">{description}</span>
                                    </button>))}
                            </div>
                            <h3 className="mb-3 mt-5 text-sm font-bold">سمات الشخصية والكفاءات المحورية</h3>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {skills.map(([name, score]) => (<div key={name}>
                                        <p className="flex justify-between gap-2 text-xs">{name}<bdi className="text-cyan-300">{score}%</bdi></p>
                                        <progress className="h-2 w-full accent-cyan-300" aria-label={name} value={score} max={100}/>
                                    </div>))}
                            </div>
                            <h3 className="mb-2 mt-5 text-sm font-bold">المهارات والاهتمامات ({draft.interests.length} / {topics.length})</h3>
                            <div className="flex flex-wrap gap-2">
                                {topics.map((topic) => (<button key={topic} type="button" disabled={!editing} aria-pressed={draft.interests.includes(topic)} className={'rounded-full px-3 py-1 text-xs ' + (draft.interests.includes(topic) ? 'bg-violet-300 text-violet-950' : 'bg-[#242839]')} onClick={() => toggleInterest(topic)}>{topic}</button>))}
                            </div>
                        </section>

                        <section className={panel}>
                            <h2 className="text-lg font-extrabold">ملخص السجل الأكاديمي</h2>
                            <p className="mt-2 text-xs text-slate-400">نظرة عامة على الفصول المكتملة والمعدل الفصلي في بيانات العرض.</p>
                            <ul className="mt-4 space-y-2">
                                {[
            ['الفصل الدراسي الأول 2023 / 2024', '18 ساعة معتمدة', '3.75'],
            ['الفصل الدراسي الثاني 2023 / 2024', '19 ساعة معتمدة', '3.88'],
        ].map(([term, credits, gpa]) => (<li key={term} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#1b202d] p-3">
                                        <div><strong className="text-sm">{term}</strong><p className="text-xs text-slate-400">{credits}</p></div>
                                        <span className="rounded bg-violet-300/10 px-3 py-1 text-sm text-violet-300">المعدل <bdi>{gpa}</bdi></span>
                                    </li>))}
                            </ul>
                        </section>

                        <section className={panel}>
                            <h2 className="text-lg font-extrabold">إعدادات وتيرة المذاكرة والأفاتار</h2>
                            <label htmlFor="daily-goal" className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
                                الهدف اليومي لساعات الاستذكار <bdi className="font-bold text-cyan-300">{draft.goal} ساعات / يوميًا</bdi>
                            </label>
                            <input id="daily-goal" className="mt-2 w-full accent-cyan-300" type="range" min="0.5" max="12" step="0.5" value={draft.goal} disabled={!editing} onChange={(event) => updateProfile({ goal: Number(event.target.value) })}/>
                            <h3 className="mb-2 mt-4 text-sm font-bold">الأفاتار الهولوغرافي المخصص</h3>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {avatars.map((avatar, index) => (<button key={avatar} type="button" disabled={!editing} aria-pressed={draft.avatar === avatar} className={'rounded-xl border p-3 text-xs ' + (draft.avatar === avatar ? 'border-cyan-300/40 bg-cyan-300/10' : 'border-transparent bg-[#1b202d]')} onClick={() => updateProfile({ avatar })}>
                                        <span aria-hidden="true" className="mb-2 block text-2xl text-cyan-300">{avatarSymbols[index]}</span>{avatar}
                                    </button>))}
                            </div>
                        </section>

                        <div className="flex flex-wrap gap-2">
                            {editing ? (<>
                                    <button type="button" className={primary} onClick={handleSave}>حفظ التعديلات</button>
                                    <button type="button" className={button} onClick={cancelEditing}>إلغاء</button>
                                </>) : (<a href="#settings" className={primary} onClick={startEditing}>تعديل الملف الشخصي</a>)}
                        </div>
                        <p role="status" className="text-sm text-cyan-300">{message}</p>
                    </div>

                    <aside aria-label="معاينة البطاقة" className="space-y-3 xl:col-start-2 xl:row-start-1">
                        <div className="flex flex-wrap justify-between gap-2 text-xs">
                            <span>بطاقة الهولوغرام الحية</span><span className="text-cyan-300">معاينة مباشرة</span>
                        </div>
                        <div className="rounded-2xl bg-linear-to-l from-violet-300 via-cyan-300 to-amber-300 pt-1">
                            <div className={panel}>
                                <p className="text-xs text-slate-300">جامعة النجاح الوطنية • البطاقة الأكاديمية التجريبية</p>
                                <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#1b202d] p-3">
                                    <span aria-hidden="true" className="rounded-xl bg-cyan-300/10 px-4 py-3 text-3xl text-cyan-300">{avatarSymbols[avatars.indexOf(draft.avatar)]}</span>
                                    <div>
                                        <h2 className="font-extrabold">{draft.name.trim() || 'اسم الطالب'}</h2>
                                        <p className="text-xs text-cyan-300">{draft.role} • {draft.avatar}</p>
                                        <p className="mt-1 text-xs text-slate-400">{draft.major} • {draft.year}</p>
                                    </div>
                                </div>
                                <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl bg-[#1b202d] p-3 text-center text-xs">
                                    <p>المعدل<strong className="block text-cyan-300">3.82</strong></p>
                                    <p>النقاط<strong className="block text-amber-300">14.2k</strong></p>
                                    <p>السلسلة<strong className="block text-amber-300">5d</strong></p>
                                    <p>المهام<strong className="block text-violet-300">42</strong></p>
                                </div>
                                <div className="mt-4 rounded-xl bg-[#1b202d] p-4">
                                    <h3 className="text-xs font-bold">رادار القدرات الأكاديمية</h3>
                                    <div className="relative mx-auto my-4 aspect-square w-32 bg-[#28394c] [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)]">
                                        <div className="absolute inset-2 bg-cyan-300/55 [clip-path:polygon(50%_0%,88%_18%,80%_76%,50%_92%,9%_72%,5%_22%)]"/>
                                    </div>
                                    <p className="text-center text-xs text-slate-400">الخوارزميات • التطوير • الأمن • الأنظمة</p>
                                </div>
                                <div id="badges" className="mt-4">
                                    <div className="mb-2 flex flex-wrap gap-3 text-xs text-cyan-300">
                                        <a href="/achievements#badge-grid" className="hover:underline">عرض الشارات</a>
                                        <a href="/skills" className="hover:underline">عرض شجرة المهارات</a>
                                    </div>
                                    <h3 className="text-xs font-bold text-slate-300">الشارات المحجوزة</h3>
                                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                                        {['لوحة الشرف', 'درع الوافدين', 'Top 500'].map((badge) => (<span key={badge} className="rounded bg-amber-300/10 px-2 py-1 text-amber-300">{badge}</span>))}
                                    </div>
                                </div>
                                <p className="mt-4 flex justify-between gap-2 text-xs"><span>التقدم نحو المستوى 8</span><bdi className="text-amber-300">14,250 / 17,500 XP</bdi></p>
                                <progress className="mt-1 h-2 w-full accent-violet-300" aria-label="التقدم نحو المستوى 8" value={14250} max={17500}/>
                            </div>
                        </div>
                        <label className="flex items-center justify-between gap-3 rounded-xl bg-[#171b27] p-4 text-sm">
                            نشر البطاقة في لوحة صدارة الكلية
                            <input className="size-4 accent-violet-300" type="checkbox" checked={draft.visible} disabled={!editing} onChange={(event) => updateProfile({ visible: event.target.checked })}/>
                        </label>
                    </aside>
                </div>
            </div>
        </div>);
}
