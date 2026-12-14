import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { Panel } from '../../components/shared/Panel.jsx';
import '../../styles/hamza-pages.css';
import { claims, profiles } from '../../services/resources.js';
import { campusDate } from '../../utils/dates.js';
function Bar({ value }) { const n = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)); return <div className="bar" role="progressbar" aria-valuenow={n} aria-valuemin={0} aria-valuemax={100}><div style={{ width: n + '%' }}/></div>; }
export default function CareerRoadmapPage() {
    const { session } = useAuth();
    const userId = session.userId;
    const profile = useResource('profiles', { id: userId });
    const claims = useResource('claims', { filters: { userId } });
    const all = [profile, claims];
    if (all.some(r => r.status === 'error' || !r.data))
        return <AsyncState status={all.some(r => r.status === 'error') ? 'error' : 'loading'} onRetry={() => all.forEach(r => r.reload())}/>;
    return <div className="hamza-page" dir="rtl"><CareerRoadmap key={userId} userId={userId} profile={profile.data} claimList={claims.data}/></div>;
}
const tracks = ['هندسة البرمجيات / تطوير الخوادم', 'الأمن السيبراني واختبار الاختراق', 'الذكاء الاصطناعي وتعلم الآلة', 'الحوسبة السحابية وعمليات التطوير'];
const skills = [['تطوير الخوادم باستخدام Go وPython', 'الحاويات والخدمات المصغرة', 'تصميم الأنظمة الموزعة', 'تدفق البيانات باستخدام Kafka وRedis'], ['أمن الشبكات', 'Linux', 'الاختراق الأخلاقي', 'التشفير'], ['Python', 'الإحصاء', 'تعلم الآلة', 'نشر النماذج'], ['Linux', 'Docker', 'المنصات السحابية', 'CI/CD']];
function CareerRoadmap({ userId, profile, claimList }) { const [track, setTrack] = useState(0); const submitted = claimList.some(c => c.sourceKey === 'career-capstone'); const [saving, setSaving] = useState(false); const [notice, setNotice] = useState(''); const [rsvp, setRsvp] = useState(false); const [portfolio, setPortfolio] = useState(profile.portfolioNotes ?? ''); const [editing, setEditing] = useState(false); async function reward() { if (saving || submitted)
    return; setSaving(true); try {
    await claims.create({ id: 'claim-' + userId + '-career-capstone', userId, sourceKey: 'career-capstone', xp: 250, localDate: campusDate(), createdAt: new Date().toISOString() });
    setNotice('تم حفظ 250 نقطة خبرة.');
}
catch {
    setNotice('تعذر حفظ المكافأة. أعد المحاولة.');
}
finally {
    setSaving(false);
} } async function savePortfolio() { try {
    await profiles.patch(userId, { portfolioNotes: portfolio });
    setEditing(false);
    setNotice('تم حفظ الملف المهني.');
}
catch {
    setNotice('تعذر حفظ الملف المهني.');
} } return <><p role="status">{notice}</p><p className="muted">المراحل والنسب والفرص أمثلة تجريبية؛ تسجيل المشروع يحفظ المكافأة فعليًا، وتسجيل الاهتمام لا يرسل طلبًا للشركة.</p><div className="eyebrow">التطوير المهني | خريطة المسار</div><div className="metrics"><span>الجاهزية للسوق: 68% (تجريبي)</span><span>الهدف: تدريب صيفي (مثال)</span><span>توافق الخريجين: 94% (تجريبي)</span></div><h1>المسار المهني وخريطة التطور</h1><p className="muted">اربط دراستك ومشاريعك بالمهارات المطلوبة في سوق العمل.</p><div className="tabs">{tracks.map((name, i) => <button key={name} className={track === i ? 'active' : ''} onClick={() => setTrack(i)}>{name}</button>)}</div><div className="columns"><div id="career-phases"><Panel title="مراحل المسار المهني"><article className="phase"><small>المرحلة 01 · مثال مكتمل 100%</small><h3>الأساسيات والخوارزميات</h3><p>مبادئ الحاسوب وهياكل البيانات وتحليل التعقيد وتحسين الكود.</p><ul><li>أكثر من 100 مسألة سهلة ومتوسطة</li><li>إدارة الإصدارات باستخدام Git وGitHub</li><li>التأهل لمسابقة البرمجة الجامعية</li></ul><strong className="gold">450 نقطة خبرة (مثال غير مضاف للرصيد)</strong></article><article className="phase current"><small>المرحلة 02 · {submitted ? 'مكتملة' : 'قيد التنفيذ • 75% (تجريبي)'}</small><h3>الأنظمة وواجهات البرمجة والمشاريع</h3><p>بناء أنظمة عميل وخادم وخدمات مصغرة.</p><Bar value={submitted ? 100 : 75}/><p>{submitted ? '4' : '3'} من 4 مكتملة</p><ul><li>واجهة RESTful باستخدام Docker — جاهزة (مثال)</li><li>تصميم قاعدة PostgreSQL — جاهز (مثال)</li><li>منصة تعاونية متكاملة — {submitted ? 'جاهز' : 'قيد التنفيذ (2/3)'}</li></ul><button disabled={submitted || saving} onClick={reward}>{submitted ? '✓ تم تسجيل المشروع' : 'تسجيل عرض المشروع (+250 نقطة خبرة)'}</button></article><article className="phase"><small>المرحلة 03 · الهدف الحالي</small><h3>التدريب في قطاع التكنولوجيا</h3><p>تدريب محلي في رام الله أو روابي أو عن بُعد</p><p>تحسين السيرة الذاتية والملف المهني (مثال)</p><p>مقابلات تجريبية: 0 / 4 · طلبات: 3 / 15 (مثال)</p><p>ASAL Technologies · Exalt Technologies · Foothill Solutions · Amazon MENA</p></article>{['مشروع التخرج والمصادر المفتوحة', 'التوظيف بعد التخرج'].map((name, i) => <article className="phase locked" key={name}><small>🔒 المرحلة 0{i + 4}</small><h3>{name}</h3><p>{i === 0 ? 'يفتح في السنة الرابعة' : 'المرحلة النهائية'}</p></article>)}</Panel></div><div><Panel title="فجوات المهارات"><p className="muted">{tracks[track]} — مؤشرات تجريبية</p>{skills[track].map((name, i) => <div className="skill" key={name}><p>{name} <strong>{[85, 60, 40, 20][i]}%</strong></p><Bar value={[85, 60, 40, 20][i]}/></div>)}</Panel><section id="opportunities"><Panel title="الفرص المهنية والخريجون"><small className="gold">فعالية جامعية تجريبية</small><h3>يوم برمجي مع شركة ASAL (مثال)</h3><p>مثال لتحدٍ هندسي في مبنى G.</p><button onClick={() => setRsvp(!rsvp)}>{rsvp ? '✓ تم تحديد الحضور (تجريبي)' : 'تسجيل اهتمام تجريبي'}</button><h3>أمثلة لشركات توظيف الخريجين</h3>{['ASAL Tech — 68 خريجًا (مثال)', 'Exalt Tech — 44 خريجًا (مثال)', 'Harri / Progineer — 32 خريجًا (مثال)', 'Souq / Amazon — 19 خريجًا (مثال)'].map(x => <p key={x}>{x}</p>)}</Panel></section><Panel title="الملف المهني"><div className="metrics">إحصاءات نموذجية: 34 تعديلًا و3 مشاريع منشورة</div><p>{portfolio || 'لا يوجد ربط فعلي مع GitHub؛ أضف ملاحظاتك هنا.'}</p><button onClick={() => setEditing(!editing)}>تعديل ملاحظات الملف المهني</button>{editing && <label>ملاحظات الملف المهني<input value={portfolio} onChange={e => setPortfolio(e.target.value)}/></label>}{editing && <button onClick={savePortfolio}>حفظ الملاحظات</button>}</Panel></div></div></>; }
