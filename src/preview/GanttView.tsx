import React, { useMemo, useState } from 'react';
import { AdminCard, inputClass } from '../components/admin/AdminUi';
import { toPersianDigits as fa } from '../utils/helpers';
import { NewFeatureFrame } from './PreviewMark';
import { GANTT, faDate } from './mockData';

const ROW = 38, DW = 15, TODAY = 20, HEAD = 34;

/** Earliest schedule with a delay on one task; critical path = the chain that decides the end date. */
function schedule(delayId: string, delayDays: number) {
  const byId = new Map(GANTT.map((t) => [t.id, t]));
  const out = new Map<string, { start: number; end: number }>();
  const resolve = (id: string): { start: number; end: number } => {
    const hit = out.get(id); if (hit) return hit;
    const t = byId.get(id)!;
    const depEnd = Math.max(0, ...t.deps.map((d) => resolve(d).end));
    const start = Math.max(t.start, depEnd);
    const dur = t.dur + (id === delayId ? delayDays : 0);
    const r = { start, end: start + dur }; out.set(id, r); return r;
  };
  GANTT.forEach((t) => resolve(t.id));
  const last = [...out.entries()].sort((a, b) => b[1].end - a[1].end)[0][0];
  const critical = new Set<string>([last]);
  let cur = last;
  for (;;) {
    const next = byId.get(cur)!.deps.find((d) => out.get(d)!.end === out.get(cur)!.start);
    if (!next) break; critical.add(next); cur = next;
  }
  return { out, critical, end: out.get(last)!.end };
}

export const GanttView: React.FC = () => {
  const [delayId, setDelayId] = useState('e');
  const [delay, setDelay] = useState(0);
  const base = useMemo(() => schedule('', 0), []);
  const cur = useMemo(() => schedule(delayId, delay), [delayId, delay]);
  const total = Math.max(cur.end, base.end) + 4;
  const W = total * DW;
  const x = (day: number) => W - day * DW; // time flows from right to left
  const shift = cur.end - base.end;
  const dayDate = (d: number) => new Date(Date.now() + (d - TODAY) * 86_400_000);
  const rowY = (i: number) => HEAD + i * ROW;
  const idx = new Map(GANTT.map((t, i) => [t.id, i]));

  return (
    <div className="w-full space-y-4" dir="rtl">
      <NewFeatureFrame title="نمای زمانی (Gantt)">
        <AdminCard className="space-y-4 p-5">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">پروژه: استقرار سامانهٔ انبار</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">وابستگی‌ها با پیکان نشان داده می‌شوند و مسیر بحرانی قرمز است؛ تأخیر یک فعالیت را شبیه‌سازی کنید تا اثرش روی تحویل را ببینید.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
            <span className="font-bold">اگر</span>
            <select className={inputClass} style={{ width: "14rem" }} value={delayId} onChange={(e) => setDelayId(e.target.value)} aria-label="فعالیت">
              {GANTT.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input type="range" min={0} max={15} value={delay} onChange={(e) => setDelay(Number(e.target.value))} className="w-40 accent-rose-600" aria-label="روز تأخیر" />
            <span className="font-extrabold text-rose-600">{fa(delay)} روز</span>
            <span>تأخیر بخورد،</span>
            <span className={`rounded-full px-3 py-1 font-extrabold ${shift > 0 ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50'}`}>
              {shift > 0 ? `تحویل پروژه ${fa(shift)} روز عقب می‌افتد (${faDate(dayDate(cur.end))})` : `تحویل بدون تغییر (${faDate(dayDate(cur.end))})`}
            </span>
          </div>
          <div className="flex overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="sticky right-0 z-10 w-56 shrink-0 border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div style={{ height: HEAD }} className="flex items-center px-3 text-xs font-bold text-slate-500">فعالیت / مسئول</div>
              {GANTT.map((t) => (
                <div key={t.id} style={{ height: ROW }} className="flex flex-col justify-center border-t border-slate-100 px-3 dark:border-slate-800">
                  <span className={`truncate text-sm font-semibold ${cur.critical.has(t.id) ? 'text-rose-600' : 'text-slate-800 dark:text-slate-100'}`}>{t.name}</span>
                  <span className="text-[11px] text-slate-500">{t.owner}</span>
                </div>
              ))}
            </div>
            <svg width={W} height={HEAD + GANTT.length * ROW} className="shrink-0" role="img" aria-label="نمودار زمانی پروژه">
              <defs><marker id="arr" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="#94a3b8" /></marker>
                <marker id="arrc" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="#e11d48" /></marker></defs>
              {Array.from({ length: Math.ceil(total / 7) }, (_, w) => (
                <g key={w}>
                  <line x1={x(w * 7)} x2={x(w * 7)} y1={0} y2={HEAD + GANTT.length * ROW} stroke="#e2e8f0" />
                  <text x={x(w * 7) - 4} y={21} textAnchor="end" fontSize="11" fill="#64748b">{faDate(dayDate(w * 7))}</text>
                </g>
              ))}
              {GANTT.map((t, i) => <line key={t.id} x1={0} x2={W} y1={rowY(i)} y2={rowY(i)} stroke="#f1f5f9" />)}
              <line x1={x(TODAY)} x2={x(TODAY)} y1={0} y2={HEAD + GANTT.length * ROW} stroke="#2563eb" strokeWidth="2" strokeDasharray="4 3" />
              <text x={x(TODAY) - 4} y={HEAD - 4} textAnchor="end" fontSize="10" fontWeight="700" fill="#2563eb">امروز</text>
              {GANTT.flatMap((t) => t.deps.map((d) => {
                const from = cur.out.get(d)!, to = cur.out.get(t.id)!;
                const crit = cur.critical.has(t.id) && cur.critical.has(d) && from.end === to.start;
                const y1 = rowY(idx.get(d)!) + ROW / 2, y2 = rowY(idx.get(t.id)!) + ROW / 2;
                const x1 = x(from.end), x2 = x(to.start) + 1, mx = x1 - 6;
                return <path key={`${d}-${t.id}`} d={`M${x1},${y1} H${mx} V${y2} H${x2 + 2}`} fill="none" stroke={crit ? '#e11d48' : '#94a3b8'} strokeWidth={crit ? 2 : 1.3} markerEnd={`url(#${crit ? 'arrc' : 'arr'})`} />;
              }))}
              {GANTT.map((t, i) => {
                const s = cur.out.get(t.id)!, b = base.out.get(t.id)!, crit = cur.critical.has(t.id);
                const late = s.end > b.end;
                return (
                  <g key={t.id}>
                    {late && <rect x={x(b.end)} y={rowY(i) + 12} width={(b.end - b.start) * DW} height={14} rx={7} fill="none" stroke="#94a3b8" strokeDasharray="3 3" />}
                    <rect x={x(s.end)} y={rowY(i) + 9} width={(s.end - s.start) * DW} height={20} rx={7} fill={crit ? '#e11d48' : late ? '#f59e0b' : '#6366f1'} />
                    <text x={x(s.end) + ((s.end - s.start) * DW) / 2} y={rowY(i) + 23} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{(s.end - s.start) * DW >= 46 ? `${fa(s.end - s.start)} روز` : fa(s.end - s.start)}</text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-1.5"><i className="h-3 w-5 rounded bg-rose-600" /> مسیر بحرانی</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-5 rounded bg-amber-500" /> عقب‌افتاده به‌خاطر وابستگی</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-5 rounded bg-indigo-500" /> عادی</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-5 rounded border border-dashed border-slate-400" /> برنامهٔ اولیه</span>
          </div>
        </AdminCard>
      </NewFeatureFrame>
    </div>
  );
};
