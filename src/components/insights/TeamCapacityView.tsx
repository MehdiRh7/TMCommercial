import React, { useEffect, useMemo, useState } from 'react';
import { Gauge } from 'lucide-react';
import { AdminCard, Notice, inputClass } from '../admin/AdminUi';
import { toPersianDigits as fa } from '../../utils/helpers';
import { userErrorMessage } from '../../utils/errorMessages';
import { getTeamCapacity, type TeamCapacity, type TeamCapacityRow } from '../../services/insightsApi';

const hours = (minutes: number) => {
  const sign = minutes < 0 ? '-' : '';
  const m = Math.abs(minutes);
  const h = Math.floor(m / 60), r = m % 60;
  return `${sign}${fa(h)}:${fa(String(r).padStart(2, '0'))}`;
};

/** Green while there is room, amber when nearly full, red when over capacity. */
const tone = (row: TeamCapacityRow) =>
  row.utilization === null ? 'bg-slate-300'
    : row.utilization > 1 ? 'bg-rose-600' : row.utilization > 0.8 ? 'bg-amber-500' : 'bg-emerald-500';

/** «ظرفیت زیرمجموعه‌ها»: what each person below the manager carries and how much room is left for new work. */
export const TeamCapacityView: React.FC<{ refreshKey?: number }> = ({ refreshKey }) => {
  const [includeIndirect, setIncludeIndirect] = useState(true);
  const [weeks, setWeeks] = useState(1);
  const [estimate, setEstimate] = useState(4);
  const [data, setData] = useState<TeamCapacity | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    getTeamCapacity({ includeIndirect, weeks })
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(userErrorMessage(e, 'ظرفیت زیرمجموعه‌ها بارگذاری نشد.')); });
    return () => { cancelled = true; };
  }, [includeIndirect, weeks, refreshKey]);

  const fits = useMemo(() => (data?.people || []).filter((p) => p.freeMinutes >= estimate * 60), [data, estimate]);

  return (
    <div className="w-full space-y-4" dir="rtl">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><Gauge className="h-6 w-6 text-indigo-600" /> ظرفیت زیرمجموعه‌ها</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">هر نفر چند فعالیت باز دارد، چقدر زمان از او می‌گیرد (برآورد منهای زمان ثبت‌شده) و چقدر جا برای کار تازه دارد.</p>
      </div>
      {error && <Notice type="error">{error}</Notice>}
      <AdminCard className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={includeIndirect} onChange={(e) => setIncludeIndirect(e.target.checked)} /> شامل زیرمجموعه‌های غیرمستقیم</label>
          <label className="flex items-center gap-2">بازه
            <select className={inputClass} style={{ width: '8rem' }} value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} aria-label="بازه">
              {[1, 2, 4, 8].map((w) => <option key={w} value={w}>{fa(w)} هفته</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2">کار تازه
            <input type="number" min={1} max={200} className={inputClass} style={{ width: '5rem' }} value={estimate} onChange={(e) => setEstimate(Math.max(1, Number(e.target.value) || 1))} aria-label="برآورد کار تازه (ساعت)" /> ساعت
          </label>
          {data && <span className="rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-700 dark:bg-emerald-950/50">{fa(fits.length)} نفر جا دارند</span>}
        </div>
        {!data && !error && <div className="py-10 text-center text-sm text-slate-500">در حال بارگذاری…</div>}
        {data && data.people.length === 0 && <div className="py-10 text-center text-sm text-slate-500">زیرمجموعه‌ای برای نمایش وجود ندارد.</div>}
        {data && data.people.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-right text-xs text-slate-500">
                  <th className="p-2">نفر</th><th className="p-2">باز</th><th className="p-2">دیرکرد</th><th className="p-2">بدون برآورد</th>
                  <th className="p-2">زمان باقی‌مانده</th><th className="p-2">ظرفیت</th><th className="p-2">جای خالی</th><th className="p-2 w-40">بار</th>
                </tr>
              </thead>
              <tbody>
                {data.people.map((p) => (
                  <tr key={p.userId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="p-2"><div className="font-semibold">{p.name}</div><div className="text-[11px] text-slate-500">{p.positionTitle || '—'}</div></td>
                    <td className="p-2 tabular-nums">{fa(p.openTasks)}</td>
                    <td className={`p-2 tabular-nums ${p.overdueTasks ? 'font-bold text-rose-600' : ''}`}>{fa(p.overdueTasks)}</td>
                    <td className={`p-2 tabular-nums ${p.unestimatedTasks ? 'text-amber-600' : ''}`} title="این فعالیت‌ها در محاسبه زمان وارد نشده‌اند">{fa(p.unestimatedTasks)}</td>
                    <td className="p-2 tabular-nums">{hours(p.remainingMinutes)}</td>
                    <td className="p-2 tabular-nums">{hours(p.capacityMinutes)}</td>
                    <td className={`p-2 font-bold tabular-nums ${p.freeMinutes < 0 ? 'text-rose-600' : p.freeMinutes >= estimate * 60 ? 'text-emerald-600' : ''}`}>{hours(p.freeMinutes)}</td>
                    <td className="p-2">
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar" aria-valuenow={Math.round((p.utilization ?? 0) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`بار ${p.name}`}>
                        <div className={`h-2 rounded-full ${tone(p)}`} style={{ width: `${Math.min(100, Math.round((p.utilization ?? 0) * 100))}%` }} />
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{p.utilization === null ? '—' : `${fa(Math.round(p.utilization * 100))}٪`}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-slate-500">ساعت‌ها به صورت «ساعت:دقیقه» است. فعالیت مشترک بین چند مسئول به‌طور مساوی تقسیم می‌شود و فعالیت‌های بدون برآورد در زمان لحاظ نمی‌شوند.</p>
      </AdminCard>
    </div>
  );
};
