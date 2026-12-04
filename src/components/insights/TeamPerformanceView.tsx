import React, { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { AdminCard, Notice, inputClass } from '../admin/AdminUi';
import { toPersianDigits as fa } from '../../utils/helpers';
import { userErrorMessage } from '../../utils/errorMessages';
import { getTeamPerformance, type TeamPerformance } from '../../services/insightsApi';

/** «گزارش عملکرد»: what the people below the manager finished, how much of it on time, and how often work came back from review. */
export const TeamPerformanceView: React.FC<{ refreshKey?: number }> = ({ refreshKey }) => {
  const [includeIndirect, setIncludeIndirect] = useState(true);
  const [days, setDays] = useState(90);
  const [data, setData] = useState<TeamPerformance | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    getTeamPerformance({ includeIndirect, days })
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(userErrorMessage(e, 'گزارش عملکرد بارگذاری نشد.')); });
    return () => { cancelled = true; };
  }, [includeIndirect, days, refreshKey]);

  return (
    <div className="w-full space-y-4" dir="rtl">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><TrendingUp className="h-6 w-6 text-indigo-600" /> گزارش عملکرد زیرمجموعه‌ها</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">فعالیت‌های خاتمه‌یافتهٔ بازه، سهم به‌موقع، میانگین دیرکرد، تعداد بازگشت از بازبینی و کارهای باز فعلی هر نفر.</p>
      </div>
      {error && <Notice type="error">{error}</Notice>}
      <AdminCard className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={includeIndirect} onChange={(e) => setIncludeIndirect(e.target.checked)} /> شامل زیرمجموعه‌های غیرمستقیم</label>
          <label className="flex items-center gap-2">بازه
            <select className={inputClass} style={{ width: '9rem' }} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="بازه">
              {[30, 90, 180, 365].map((d) => <option key={d} value={d}>{fa(d)} روز اخیر</option>)}
            </select>
          </label>
        </div>
        {!data && !error && <div className="py-10 text-center text-sm text-slate-500">در حال بارگذاری…</div>}
        {data && data.people.length === 0 && <div className="py-10 text-center text-sm text-slate-500">زیرمجموعه‌ای برای نمایش وجود ندارد.</div>}
        {data && data.people.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-right text-xs text-slate-500">
                <th className="p-2">نفر</th><th className="p-2">خاتمه‌یافته</th><th className="p-2">به‌موقع</th><th className="p-2">با تأخیر</th>
                <th className="p-2">میانگین دیرکرد (روز)</th><th className="p-2">بازگشت از بازبینی</th><th className="p-2">باز</th><th className="p-2">موعد گذشته</th>
              </tr></thead>
              <tbody>
                {data.people.map((p) => (
                  <tr key={p.userId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="p-2"><div className="font-semibold">{p.name}</div><div className="text-[11px] text-slate-500">{p.positionTitle || '—'}</div></td>
                    <td className="p-2 tabular-nums">{fa(p.completed)}</td>
                    <td className={`p-2 tabular-nums ${p.onTimeRate !== null && p.onTimeRate < 0.7 ? 'font-bold text-rose-600' : 'text-emerald-600'}`}>{p.onTimeRate === null ? '—' : `${fa(Math.round(p.onTimeRate * 100))}٪`}</td>
                    <td className="p-2 tabular-nums">{fa(p.late)}</td>
                    <td className="p-2 tabular-nums">{p.averageDaysLate === null ? '—' : fa(p.averageDaysLate)}</td>
                    <td className={`p-2 tabular-nums ${p.returnedFromReview ? 'text-amber-600' : ''}`}>{fa(p.returnedFromReview)}</td>
                    <td className="p-2 tabular-nums">{fa(p.openNow)}</td>
                    <td className={`p-2 tabular-nums ${p.overdueNow ? 'font-bold text-rose-600' : ''}`}>{fa(p.overdueNow)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-slate-500">فعالیت مشترک برای هر مسئول جداگانه شمرده می‌شود. «به‌موقع» یعنی در یا پیش از مهلت (به وقت ایران) خاتمه یافته باشد.</p>
      </AdminCard>
    </div>
  );
};
