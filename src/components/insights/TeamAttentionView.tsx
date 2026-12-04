import React, { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import { AdminCard, Notice, inputClass } from '../admin/AdminUi';
import { toPersianDigits as fa } from '../../utils/helpers';
import { userErrorMessage } from '../../utils/errorMessages';
import { getTeamAttention, type AttentionItem, type AttentionReason, type TeamAttention } from '../../services/insightsApi';
import type { Task } from '../../types';
import { faDay } from '../extensions/ExtensionCard';

const REASON: Record<AttentionReason, { label: (d: number) => string; cls: string }> = {
  overdue: { label: (d) => `${fa(d)} روز دیرکرد`, cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200' },
  review: { label: (d) => `${fa(d)} روز در انتظار بازبینی`, cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200' },
  idle: { label: (d) => `${fa(d)} روز بدون هیچ حرکتی`, cls: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200' },
  unstarted: { label: (d) => (d === 0 ? 'امروز سررسید است و شروع نشده' : `${fa(d)} روز به مهلت مانده و شروع نشده`), cls: 'bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200' },
};

const num = (v: string, fallback: number) => Math.max(0, Math.min(365, Number(v) || fallback));

/** «نیازمند توجه»: the open tasks of the people below the manager that are late, forgotten, stuck in review or about to be missed. */
export const TeamAttentionView: React.FC<{ tasks: Task[]; onOpenTask?: (task: Task) => void; refreshKey?: number }> = ({ tasks, onOpenTask, refreshKey }) => {
  const [includeIndirect, setIncludeIndirect] = useState(true);
  const [overdueDays, setOverdueDays] = useState(1);
  const [idleDays, setIdleDays] = useState(7);
  const [reviewDays, setReviewDays] = useState(3);
  const [data, setData] = useState<TeamAttention | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const t = setTimeout(() => {
      getTeamAttention({ includeIndirect, overdueDays, idleDays: Math.max(1, idleDays), reviewDays: Math.max(1, reviewDays) })
        .then((d) => { if (!cancelled) setData(d); })
        .catch((e) => { if (!cancelled) setError(userErrorMessage(e, 'فهرست بارگذاری نشد.')); });
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [includeIndirect, overdueDays, idleDays, reviewDays, refreshKey]);

  const open = (item: AttentionItem) => { const task = tasks.find((t) => t.id === item.taskId); if (task) onOpenTask?.(task); };

  return (
    <div className="w-full space-y-4" dir="rtl">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><BellRing className="h-6 w-6 text-indigo-600" /> نیازمند توجه</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">کارهای باز زیرمجموعه‌ها که دیر شده‌اند، رها شده‌اند، در بازبینی مانده‌اند یا نزدیک است از دست بروند. آستانه‌ها را خودتان تعیین می‌کنید.</p>
      </div>
      {error && <Notice type="error">{error}</Notice>}
      <AdminCard className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={includeIndirect} onChange={(e) => setIncludeIndirect(e.target.checked)} /> شامل زیرمجموعه‌های غیرمستقیم</label>
          <label className="flex items-center gap-2">دیرکرد از <input type="number" min={0} className={inputClass} style={{ width: '4.5rem' }} value={overdueDays} onChange={(e) => setOverdueDays(num(e.target.value, 0))} aria-label="روز دیرکرد" /> روز</label>
          <label className="flex items-center gap-2">بدون حرکت از <input type="number" min={1} className={inputClass} style={{ width: '4.5rem' }} value={idleDays} onChange={(e) => setIdleDays(num(e.target.value, 1))} aria-label="روز بدون حرکت" /> روز</label>
          <label className="flex items-center gap-2">در بازبینی از <input type="number" min={1} className={inputClass} style={{ width: '4.5rem' }} value={reviewDays} onChange={(e) => setReviewDays(num(e.target.value, 1))} aria-label="روز در بازبینی" /> روز</label>
        </div>
        {!data && !error && <div className="py-10 text-center text-sm text-slate-500">در حال بارگذاری…</div>}
        {data && data.items.length === 0 && <div className="py-10 text-center text-sm text-emerald-700">موردی نیست؛ همه‌چیز در مسیر است.</div>}
        {data?.items.map((i) => (
          <button key={`${i.taskId}-${i.reason}`} type="button" onClick={() => open(i)} className="flex w-full flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-3 text-right text-sm hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:hover:bg-slate-800/50">
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${REASON[i.reason].cls}`}>{REASON[i.reason].label(i.days)}</span>
            <span className="font-semibold">{i.title}</span>
            <span className="text-xs text-slate-500">{i.personName || '—'} · مهلت {faDay(i.dueDate)}</span>
          </button>
        ))}
        <p className="text-xs text-slate-500">فقط فهرست می‌کند و به کسی پیام نمی‌دهد. برای بالا بردن خودکار فعالیت دیرکرددار، قاعدهٔ «موعد گذشته ← ارجاع به مدیر» را در بخش اتوماسیون تعریف کنید.</p>
      </AdminCard>
    </div>
  );
};
