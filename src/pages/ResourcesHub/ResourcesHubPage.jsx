import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { RESOURCE_CATEGORIES } from '../../constants/domain.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { Panel } from '../../components/shared/Panel.jsx';
import '../../styles/hamza-pages.css';
import { profiles } from '../../services/resources.js';
export default function ResourcesHubPage() {
    const { session } = useAuth();
    const userId = session.userId;
    const profile = useResource('profiles', { id: userId });
    const resources = useResource('resources');
    const courses = useResource('courses');
    const all = [profile, resources, courses];
    if (all.some(r => r.status === 'error' || !r.data))
        return <AsyncState status={all.some(r => r.status === 'error') ? 'error' : 'loading'} onRetry={() => all.forEach(r => r.reload())}/>;
    return <div className="hamza-page" dir="rtl"><ResourcesHub key={userId} userId={userId} profile={profile.data} items={resources.data} courses={courses.data}/></div>;
}
const categoryNames = { 'past-exams': 'امتحانات سابقة', 'study-notes': 'ملخصات دراسية', 'slides': 'شرائح المحاضرات', 'code': 'أكواد برمجية', 'books': 'كتب', 'dev-tools': 'أدوات التطوير', 'campus-links': 'روابط الجامعة', 'tutorials': 'شروحات' };
const facultyNames = { 'faculty-it': 'كلية تكنولوجيا المعلومات', 'faculty-engineering': 'كلية الهندسة', 'faculty-science': 'كلية العلوم' };
function ResourcesHub({ userId, profile, items, courses }) {
    const [query, setQuery] = useState('');
    const [params, setParams] = useSearchParams();
    const category = params.get('category') ?? '';
    const courseId = params.get('courseId') ?? '';
    function updateFilter(name, value) { setParams(previous => { const next = new URLSearchParams(previous); if (value)
        next.set(name, value);
    else
        next.delete(name); return next; }, { replace: true, preventScrollReset: true }); }
    const [faculty, setFaculty] = useState('');
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState('');
    const [selected, setSelected] = useState(null);
    const saved = profile.bookmarkedResourceIds ?? [];
    const title = r => r.title?.ar ?? r.title?.en ?? '';
    const summary = r => r.summary?.ar ?? r.summary?.en ?? '';
    const code = r => courses.find(c => c.id === r.courseId)?.code ?? '';
    const filtered = items.filter(r => (!category || r.category === category) && (!courseId || r.courseId === courseId) && (!faculty || r.facultyId === faculty) && (title(r) + ' ' + summary(r) + ' ' + code(r)).toLowerCase().includes(query.toLowerCase()));
    async function toggle(id) { if (saving)
        return; setSaving(true); try {
        await profiles.patch(userId, { bookmarkedResourceIds: saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id] });
        setNotice('تم الحفظ');
    }
    catch {
        setNotice('تعذر الحفظ');
    }
    finally {
        setSaving(false);
    } }
    return <div dir="rtl"><h1>بنك الموارد ومستودع المعرفة الأكاديمية</h1><p role="status">{notice}</p><div className="filters"><input aria-label="بحث" placeholder="ابحث عن مساق أو مورد" value={query} onChange={e => setQuery(e.target.value)}/><select aria-label="الفئة" value={category} onChange={e => updateFilter("category", e.target.value)}><option value="">كافة الموارد</option>{[...new Set([...RESOURCE_CATEGORIES, ...items.map(r => r.category), ...(category ? [category] : [])])].map(c => <option key={c} value={c}>{categoryNames[c] ?? "تصنيف آخر"}</option>)}</select><select aria-label="المساق" value={courseId} onChange={e => updateFilter("courseId", e.target.value)}><option value="">كل المساقات</option>{courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.title?.ar ?? c.code}</option>)}{courseId && !courses.some(c => c.id === courseId) && <option value={courseId}>مساق غير متاح</option>}</select><select aria-label="الكلية" value={faculty} onChange={e => setFaculty(e.target.value)}><option value="">كل الكليات</option>{[...new Set(items.map(r => r.facultyId))].map(c => <option key={c} value={c}>{facultyNames[c] ?? "كلية أخرى"}</option>)}</select></div><div className="columns"><div id="resource-list"><Panel title="موارد المساقات"><div className="cards">{filtered.map(r => <article className="tile" key={r.id}><small>{code(r)}</small><h3>{title(r)}</h3><p>{summary(r)}</p><button onClick={() => setSelected(r)}>استعراض</button><button disabled={saving} onClick={() => toggle(r.id)}>{saved.includes(r.id) ? 'إزالة الحفظ' : 'حفظ'}</button></article>)}</div>{!filtered.length && <p>لا توجد موارد مطابقة للتصفية الحالية. يمكنك تغيير التصنيف أو المساق.</p>}{selected && <article className="tile"><h3>{title(selected)}</h3><p>{summary(selected)}</p>{selected.assetPath?.startsWith('fixtures/') && <a href={import.meta.env.BASE_URL + selected.assetPath} download>تحميل الملف</a>}<button onClick={() => setSelected(null)}>إغلاق</button></article>}</Panel><Panel title="روابط الجامعة"><div className="tabs"><a href="https://zajel.najah.edu/">زاجل</a><a href="https://moodle.najah.edu/">موودل</a><a href="https://www.najah.edu/">جامعة النجاح</a></div></Panel></div><div><Panel title="مواردك المحفوظة">{items.filter(r => saved.includes(r.id)).map(r => <p key={r.id}>{title(r)} <button disabled={saving} onClick={() => toggle(r.id)}>إزالة</button></p>)}</Panel><Panel title="مساهمات المجتمع الأكاديمي"><p>رفع الملفات غير متاح في خادم المشروع الحالي. يلزم توفير خدمة رفع ومراجعة الملفات قبل تفعيل هذه الميزة.</p></Panel></div></div></div>;
}
