import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { AsyncState } from '../../components/shared/AsyncState.jsx';
import { Panel } from '../../components/shared/Panel.jsx';
import '../../styles/hamza-pages.css';
import { profiles } from '../../services/resources.js';
import { calculateXp } from '../../utils/calculations.js';
function Bar({ value }) { const n = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)); return <div className="bar" role="progressbar" aria-valuenow={n} aria-valuemin={0} aria-valuemax={100}><div style={{ width: n + '%' }}/></div>; }
export default function AchievementsPage() {
    const { session } = useAuth();
    const userId = session.userId;
    const profile = useResource('profiles', { id: userId });
    const claims = useResource('claims', { filters: { userId } });
    const attendance = useResource('attendance', { filters: { userId } });
    const all = [profile, claims, attendance];
    if (all.some(r => r.status === 'error' || !r.data))
        return <AsyncState status={all.some(r => r.status === 'error') ? 'error' : 'loading'} onRetry={() => all.forEach(r => r.reload())}/>;
    return <div className="hamza-page" dir="rtl"><Achievements key={userId} userId={userId} profile={profile.data} claimList={claims.data} xp={calculateXp({ baseXp: profile.data.baseXp, claims: claims.data, attendance: attendance.data, skillDelta: profile.data.skillState?.xpDelta })}/></div>;
}
const sampleTrophies = [{ id: 1, title: 'وسام التفوق الأكاديمي', rarity: 'أسطوري نادر', category: 1, xp: 500, progress: 100, desc: 'تحقيق معدل فصلي لا يقل عن 3.8 خلال فصل هندسي من 16 ساعة فأكثر.' }, { id: 14, title: 'محترف الخوارزميات', rarity: 'أسطوري', category: 2, xp: 350, progress: 100, desc: 'حل 150 تمرين خوارزميات ومسألة رسوم بيانية صعبة.' }, { id: 28, title: 'صائد الأخطاء البرمجية', rarity: 'ملحمي', category: 2, xp: 300, progress: 100, desc: 'تقديم خمسة إصلاحات معتمدة لمستودع الجامعة مفتوح المصدر.' }, { id: 39, title: 'إنجاز التحدي الليلي', rarity: 'نادر', category: 4, xp: 150, progress: 100, desc: 'إكمال تحدٍ برمجي ليلي.' }, { id: 40, title: 'بطل الامتحانات النصفية', rarity: 'قيد الإنجاز', category: 1, xp: 400, progress: 72, desc: 'تحقيق 90% فأكثر في الامتحانات النصفية للمساقين COMP231 وCOMP241.' }, { id: 41, title: 'نجم المصادر المفتوحة', rarity: 'قيد الإنجاز', category: 2, xp: 300, progress: 60, desc: 'تقديم 25 طلب دمج لمشاريع مفتوحة المصدر.' }, { id: 43, title: 'بطل الهاكاثون', rarity: 'تحدٍ سري', category: 4, xp: 1000, progress: 0, desc: 'الوصول إلى المراكز الثلاثة الأولى في هاكاثون الجامعات الفلسطينية.' }, { id: 42, title: 'مرشد الزملاء', rarity: 'ملحمي', category: 3, xp: 250, progress: 100, desc: 'قيادة خمس جلسات مراجعة للطلاب.' }];
const categories = ['كل الأوسمة', 'الدراسة والامتحانات', 'البرمجة والمسابقات', 'المجتمع والقيادة', 'التحديات الجامعية'];
function TrophyCard({ item, equipped, onEquip }) { return <article className={'tile trophy ' + (item.progress === 0 ? 'locked' : '')}><small className="gold">{item.rarity} · #ACH-{String(item.id)}</small><div className="crest">{item.progress === 100 ? '🏅' : item.progress === 0 ? '🔒' : '🛡'}</div><h3>{item.title}</h3><p>{item.desc}</p><strong className="gold">+{item.xp} نقطة خبرة</strong>{item.progress === 100 ? <><p className="cyan">✓ مفتوح</p><button onClick={() => onEquip(item.id)}>{equipped ? 'إزالة الوسام' : 'تثبيت الوسام'}</button></> : <><Bar value={item.progress}/><p>{item.progress === 0 ? 'مغلق' : item.progress + '% مكتمل'}</p></>}</article>; }
function Achievements({ xp, profile, claimList, userId }) { const [category, setCategory] = useState(0); const [query, setQuery] = useState(''); const [sort, setSort] = useState('rarity'); const [list, setList] = useState(false); const equipped = profile.equippedBadgeIds ?? []; const [saving, setSaving] = useState(false); const trophies = sampleTrophies.map(t => ({ ...t, progress: 0 })).concat([{ id: "career-capstone", title: "عرض مشروع التخرج", rarity: "ملحمي", category: 2, xp: 250, progress: claimList.some(c => c.sourceKey === "career-capstone") ? 100 : 0, desc: "تسجيل إكمال عرض المشروع." }]); const [notice, setNotice] = useState(''); const [history, setHistory] = useState(true); let shown = trophies.filter(t => (category === 0 || t.category === category) && t.title.toLowerCase().includes(query.toLowerCase())); if (sort === 'xp')
    shown.sort((a, b) => b.xp - a.xp); if (sort === 'progress')
    shown.sort((a, b) => b.progress - a.progress); if (sort === 'rarity') {
    const ranks = ['أسطوري نادر', 'أسطوري', 'ملحمي', 'نادر', 'قيد الإنجاز', 'تحدٍ سري'];
    shown.sort((a, b) => ranks.indexOf(a.rarity) - ranks.indexOf(b.rarity));
} async function equip(id) { if (saving)
    return; if (!equipped.includes(id) && equipped.length >= 3) {
    setNotice('الحد الأقصى ثلاثة أوسمة.');
    return;
} setSaving(true); try {
    await profiles.patch(userId, { equippedBadgeIds: equipped.includes(id) ? equipped.filter(x => x !== id) : [...equipped, id] });
    setNotice('تم الحفظ.');
}
catch {
    setNotice('تعذر الحفظ.');
}
finally {
    setSaving(false);
} } return <><div className="eyebrow">جامعة النجاح | سجل التكريم الأكاديمي</div><h1>الإنجازات والأوسمة</h1><p className="muted">تابع إنجازاتك الجامعية والأكاديمية والبرمجية والقيادية.</p><p className="muted">نقاط الخبرة من حسابك؛ الأوسمة غير المرتبطة بسجل المكافآت أمثلة تجريبية.</p><Panel title="نقاط خبرة الطالب"><Bar value={Math.min(100, xp / 30)}/><p>{xp} / 3,000 نقطة خبرة</p><div className="stats">{[['الأوسمة المفتوحة', trophies.filter(t => t.progress === 100).length + ' / ' + trophies.length], ['نقاط الخبرة', String(xp)], ['مرتبة الشرف', '—'], ['ترتيب الكلية', '—']].map(x => <div className="tile" key={x[0]}><small>{x[0]}</small><h2>{x[1]}</h2></div>)}</div></Panel><Panel title={'الأوسمة المثبتة (' + equipped.length + '/3)'}><div className="tabs">{trophies.filter(t => equipped.includes(t.id)).map(t => <button key={t.id} onClick={() => equip(t.id)}>🏅 {t.title} ×</button>)}</div><p role="status">{notice}</p></Panel><div className="tabs">{categories.map((x, i) => <button key={x} className={category === i ? 'active' : ''} onClick={() => setCategory(i)}>{x}</button>)}</div><div className="filters"><input placeholder="ابحث عن وسام" aria-label="ابحث عن وسام" value={query} onChange={e => setQuery(e.target.value)}/><select aria-label="ترتيب الأوسمة" value={sort} onChange={e => setSort(e.target.value)}><option value="rarity">الترتيب حسب الندرة</option><option value="progress">الأقرب إلى الاكتمال</option><option value="xp">النقاط من الأعلى للأقل</option></select><button onClick={() => setList(!list)}>{list ? 'عرض شبكي' : 'عرض قائمة'}</button></div><div className="columns"><section id="badge-grid"><h2>معرض الأوسمة</h2><div className={list ? 'list' : 'cards'}>{shown.map(t => <TrophyCard key={t.id} item={t} equipped={equipped.includes(t.id)} onEquip={equip}/>)}{shown.length === 0 && <p>لا توجد أوسمة مطابقة.</p>}</div></section><div id="activity"><Panel title="سجل المكافآت"><button onClick={() => setHistory(!history)}>{history ? 'إخفاء السجل' : 'عرض السجل'}</button>{history && claimList.map(c => <p key={c.id}>{c.sourceKey === "career-capstone" ? "مشروع التخرج" : "مكافأة مسجلة"}: +{c.xp} نقطة خبرة</p>)}</Panel><Panel title="متطلبات الأوسمة">الأوسمة الأخرى نماذج تجريبية؛ لا يتتبع الخادم الحالي متطلباتها.</Panel></div></div></>; }
