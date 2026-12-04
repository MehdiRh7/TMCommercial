import React, { useEffect, useMemo, useState } from 'react';
import { GanttChartSquare } from 'lucide-react';
import { AdminCard, Notice, inputClass } from '../admin/AdminUi';
import { toPersianDigits as fa } from '../../utils/helpers';
import { userErrorMessage } from '../../utils/errorMessages';
import { getDependencyEdges, type DependencyEdge } from '../../services/insightsApi';
import type { Task } from '../../types';
import { DAY_MS, barOf, plan, type Bar } from '../../utils/ganttPlan';

const ROW = 38, HEAD = 34, DW = 16, LABEL_W = 224;
const faDate = (day: number) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(day * DAY_MS));

/** «نمای زمانی»: the tasks that depend on each other, with arrows, the critical path and a what-if delay. */
export const GanttView: React.FC<{ tasks: Task[]; onOpenTask?: (task: Task) => void; refreshKey?: number }> = ({ tasks, onOpenTask, refreshKey }) => {
  const [edges, setEdges] = useState<DependencyEdge[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [delayId, setDelayId] = useState<string>('');
  const [delay, setDelay] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    getDependencyEdges()
      .then((e) => { if (!cancelled) setEdges(e); })
      .catch((e) => { if (!cancelled) setError(userErrorMessage(e, 'نمای زمانی بارگذاری نشد.')); });
    return () => { cancelled = true; };
  }, [refreshKey]);

  const model = useMemo(() => {
    if (!edges) return null;
    const byId = new Map<string, Task>(tasks.map((t): [string, Task] => [t.id, t]));
    const used = edges.filter((e) => byId.has(e.taskId) && byId.has(e.blockedByTaskId));
    const ids = new Set<string>(used.flatMap((e): string[] => [e.taskId, e.blockedByTaskId]));
    const bars = new Map<string, Bar>();
    ids.forEach((id) => bars.set(id, barOf(byId.get(id)!)));
    const waitsFor = new Map<string, string[]>();
    used.forEach((e) => waitsFor.set(e.taskId, [...(waitsFor.get(e.taskId) || []), e.blockedByTaskId]));
    const rows = [...bars.values()].sort((a, b) => a.start - b.start || a.end - b.end);
    return { bars, waitsFor, rows, used };
  }, [edges, tasks]);

  const pickable = model?.rows.filter((r) => !r.done) || [];
  useEffect(() => {
    if (pickable.length && !pickable.some((r) => r.id === delayId)) setDelayId(pickable[0].id);
  }, [pickable, delayId]);

  const base = useMemo(() => (model ? plan(model.bars, model.waitsFor, null, 0) : null), [model]);
  const cur = useMemo(() => (model ? plan(model.bars, model.waitsFor, delayId || null, delay) : null), [model, delayId, delay]);

  if (error) return <div className="w-full" dir="rtl"><Notice type="error">{error}</Notice></div>;
  if (!model || !base || !cur) return <div className="w-full py-16 text-center text-sm text-slate-500" dir="rtl">در حال بارگذاری…</div>;

  const header = (
    <div>
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><GanttChartSquare className="h-6 w-6 text-indigo-600" /> نمای زمانی فعالیت‌ها</h2>
      <p className="text-sm text-slate-500 dark:text-slate-400">فعالیت‌هایی که به هم وابسته‌اند، از تاریخ شروع (یا ساخت) تا مهلت. پیکان یعنی «تا این تمام نشود، آن تمام نمی‌شود».</p>
    </div>
  );
  if (model.rows.length === 0) {
    return (
      <div className="w-full space-y-4" dir="rtl">
        {header}
        <AdminCard className="p-10 text-center text-sm text-slate-500">هیچ فعالیتی با وابستگی ثبت نشده است. وابستگی را از بخش «برنامه‌ریزی» جزئیات فعالیت اضافه کنید.</AdminCard>
      </div>
    );
  }

  const min = Math.min(...model.rows.map((r) => base.out.get(r.id)!.start));
  const maxEnd = Math.max(cur.end || 0, base.end || 0, ...model.rows.map((r) => cur.out.get(r.id)!.end));
  const total = maxEnd - min + 4;
  const W = total * DW;
  const x = (day: number) => W - (day - min) * DW; // time flows from right to left
  const rowY = (i: number) => HEAD + i * ROW;
  const index = new Map<string, number>(model.rows.map((r, i): [string, number] => [r.id, i]));
  const shift = cur.end - base.end;
  const todayDay = Math.floor(Date.now() / DAY_MS);

  return (
    <div className="w-full space-y-4" dir="rtl">
      {header}
      <AdminCard className="space-y-4 p-5">
        {pickable.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
            <span className="font-bold">اگر</span>
            <select className={inputClass} style={{ width: '16rem' }} value={delayId} onChange={(e) => setDelayId(e.target.value)} aria-label="فعالیت">
              {pickable.map((r) => <option key={r.id} value={r.id}>{r.task.title}</option>)}
            </select>
            <input type="range" min={0} max={30} value={delay} onChange={(e) => setDelay(Number(e.target.value))} className="w-40 accent-rose-600" aria-label="روز تأخیر" />
            <span className="font-extrabold text-rose-600">{fa(delay)} روز</span>
            <span>تأخیر بخورد،</span>
            <span className={`rounded-full px-3 py-1 font-extrabold ${shift > 0 ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50'}`}>
              {shift > 0 ? `پایان زنجیره ${fa(shift)} روز عقب می‌افتد (${faDate(cur.end)})` : `پایان زنجیره بدون تغییر (${faDate(cur.end)})`}
            </span>
          </div>
        )}
        <div className="flex overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="sticky right-0 z-10 shrink-0 border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" style={{ width: LABEL_W }}>
            <div style={{ height: HEAD }} className="flex items-center px-3 text-xs font-bold text-slate-500">فعالیت / مسئول</div>
            {model.rows.map((r) => (
              <button key={r.id} type="button" onClick={() => onOpenTask?.(r.task)} style={{ height: ROW }} className="flex w-full cursor-pointer flex-col justify-center border-t border-slate-100 px-3 text-right hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50">
                <span className={`w-full truncate text-sm font-semibold ${cur.critical.has(r.id) ? 'text-rose-600' : 'text-slate-800 dark:text-slate-100'}`} title={r.task.title}>{r.task.title}</span>
                <span className="w-full truncate text-[11px] text-slate-500">{(r.task.responsibleUserNames && r.task.responsibleUserNames.join('، ')) || r.task.assignedUserName || '—'}</span>
              </button>
            ))}
          </div>
          <svg width={W} height={HEAD + model.rows.length * ROW} className="shrink-0" role="img" aria-label="نمودار زمانی فعالیت‌ها">
            <defs>
              <marker id="gv-arr" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="#94a3b8" /></marker>
              <marker id="gv-arrc" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="#e11d48" /></marker>
            </defs>
            {Array.from({ length: Math.ceil(total / 7) }, (_, w) => (
              <g key={w}>
                <line x1={x(min + w * 7)} x2={x(min + w * 7)} y1={0} y2={HEAD + model.rows.length * ROW} stroke="#e2e8f0" />
                <text x={x(min + w * 7) - 4} y={21} textAnchor="end" fontSize="11" fill="#64748b">{faDate(min + w * 7)}</text>
              </g>
            ))}
            {model.rows.map((r, i) => <line key={r.id} x1={0} x2={W} y1={rowY(i)} y2={rowY(i)} stroke="#f1f5f9" />)}
            {todayDay >= min && todayDay <= min + total && (
              <>
                <line x1={x(todayDay)} x2={x(todayDay)} y1={0} y2={HEAD + model.rows.length * ROW} stroke="#2563eb" strokeWidth="2" strokeDasharray="4 3" />
                <text x={x(todayDay) - 4} y={HEAD - 4} textAnchor="end" fontSize="10" fontWeight="700" fill="#2563eb">امروز</text>
              </>
            )}
            {model.used.map((e) => {
              const from = cur.out.get(e.blockedByTaskId), to = cur.out.get(e.taskId);
              if (!from || !to) return null;
              const crit = cur.critical.has(e.taskId) && cur.critical.has(e.blockedByTaskId) && from.end === to.start;
              const y1 = rowY(index.get(e.blockedByTaskId)!) + ROW / 2, y2 = rowY(index.get(e.taskId)!) + ROW / 2;
              const x1 = x(from.end), x2 = x(to.start), mx = x1 - 6;
              return <path key={`${e.blockedByTaskId}-${e.taskId}`} d={`M${x1},${y1} H${mx} V${y2} H${x2 + 2}`} fill="none" stroke={crit ? '#e11d48' : '#94a3b8'} strokeWidth={crit ? 2 : 1.3} markerEnd={`url(#${crit ? 'gv-arrc' : 'gv-arr'})`} />;
            })}
            {model.rows.map((r, i) => {
              const s = cur.out.get(r.id)!, b = base.out.get(r.id)!;
              const late = s.end > b.end;
              const critical = cur.critical.has(r.id);
              const fill = r.done ? '#94a3b8' : critical ? '#e11d48' : late ? '#f59e0b' : '#6366f1';
              const width = (s.end - s.start) * DW;
              return (
                <g key={r.id}>
                  {late && <rect x={x(b.end)} y={rowY(i) + 12} width={(b.end - b.start) * DW} height={14} rx={7} fill="none" stroke="#94a3b8" strokeDasharray="3 3" />}
                  <rect x={x(s.end)} y={rowY(i) + 9} width={width} height={20} rx={7} fill={fill} />
                  <text x={x(s.end) + width / 2} y={rowY(i) + 23} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{width >= 46 ? `${fa(s.end - s.start)} روز` : fa(s.end - s.start)}</text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5"><i className="h-3 w-5 rounded bg-rose-600" /> مسیر بحرانی</span>
          <span className="flex items-center gap-1.5"><i className="h-3 w-5 rounded bg-amber-500" /> عقب‌افتاده به‌خاطر وابستگی</span>
          <span className="flex items-center gap-1.5"><i className="h-3 w-5 rounded bg-indigo-500" /> عادی</span>
          <span className="flex items-center gap-1.5"><i className="h-3 w-5 rounded bg-slate-400" /> انجام‌شده</span>
          <span className="flex items-center gap-1.5"><i className="h-3 w-5 rounded border border-dashed border-slate-400" /> برنامهٔ اولیه</span>
        </div>
      </AdminCard>
    </div>
  );
};
