import { useState } from 'react';
import { Icon } from '../shared/Icon.jsx';
import { fmtMonth, toLocalDate } from './pageDates.js';

// تقويم شهري مع نقاط تدل على مهام مستحقة؛ الأسبوع يبدأ بالأحد
const NAMES = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
export default function MiniCalendar({ dueDates, selected, onSelect }) {
  const t = toLocalDate();
  const [view, setView] = useState({
    y: Number(t.slice(0, 4)),
    m: Number(t.slice(5, 7)) - 1,
  });
  const shift = (n) =>
    setView(({ y, m }) => {
      const d = new Date(Date.UTC(y, m + n, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });
  const first = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
  const total = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells = [
    ...Array(first).fill(null),
    ...Array.from({ length: total }, (_, i) => i + 1),
  ];
  const ds = (d) =>
    `${view.y}-${String(view.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-sans font-bold">{fmtMonth(view.y, view.m)}</h3>
        <div className="flex">
          <button
            type="button"
            aria-label="الشهر السابق"
            className="rounded p-1 hover:bg-raised"
            onClick={() => shift(-1)}
          >
            <Icon name="chevron_right" />
          </button>
          <button
            type="button"
            aria-label="الشهر التالي"
            className="rounded p-1 hover:bg-raised"
            onClick={() => shift(1)}
          >
            <Icon name="chevron_left" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
        {NAMES.map((n) => (
          <span key={n} className="text-muted">
            {n}
          </span>
        ))}
        {cells.map((d, i) =>
          d === null ? (
            <span key={`e${i}`} />
          ) : (
            <button
              key={d}
              type="button"
              onClick={() => onSelect(selected === ds(d) ? null : ds(d))}
              aria-pressed={selected === ds(d)}
              className={`relative rounded-lg py-1.5 text-xs ${selected === ds(d) ? 'bg-brand text-on-primary' : ds(d) === t ? 'border border-accent text-accent' : 'hover:bg-raised'}`}
            >
              {d}
              {dueDates.has(ds(d)) && (
                <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-amber-300" />
              )}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
