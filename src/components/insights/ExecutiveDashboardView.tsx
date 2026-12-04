import React, { useEffect, useState } from 'react';
import { AlertTriangle, ClipboardCheck, ClockAlert, Gauge, ListTodo, TrendingUp } from 'lucide-react';
import { AdminCard, Notice } from '../admin/AdminUi';
import { toPersianDigits as fa } from '../../utils/helpers';
import { userErrorMessage } from '../../utils/errorMessages';
import { getInsightsOverview, type InsightsOverview } from '../../services/insightsApi';

const Tile: React.FC<{ icon: React.ElementType; label: string; value: string; hint: string; tone: string }> = ({ icon: Icon, label, value, hint, tone }) => (
  <AdminCard className="p-4">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{label}</span>
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
    </div>
    <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{value}</p>
    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
  </AdminCard>
);

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : null);
const faDay = (iso: string) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month: 'short', day: 'numeric' }).format(new Date(`${iso}T00:00:00`));

/** «داشبورد اجرایی»: the organization at a glance, over the tasks the signed-in person may see. */
export const ExecutiveDashboardView: React.FC<{ refreshKey?: number }> = ({ refreshKey }) => {
  const [data, setData] = useState<InsightsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    getInsightsOverview()
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(userErrorMessage(e, 'داشبورد بارگذاری نشد.')); });
    return () => { cancelled = true; };
  }, [refreshKey]);

  if (error) return <div className="w-full" dir="rtl"><Notice type="error">{error}</Notice></div>;
  if (!data) return <div className="w-full py-16 text-center text-sm text-slate-500" dir="rtl">در حال بارگذاری…</div>;

  const onTime = pct(data.onTime90Days, data.completed90Days);
  const trendPct = data.trend.map((t) => pct(t.onTime, t.completed));
  const w = 320, h = 90, step = w / Math.max(1, data.trend.length - 1);
  const points = trendPct
    .map((v, i) => (v === null ? null : { x: w - (data.trend.length - 1 - i) * step, y: h - (v / 100) * h }))
    .filter((p): p is { x: number; y: number } => p !== null);
  const maxOverdue = Math.max(1, ...data.mostOverdue.map((p) => p.overdue));

  return (
    <div className="w-full space-y-4" dir="rtl">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">داشبورد اجرایی</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">وضعیت فعالیت‌هایی که به آن‌ها دسترسی دارید، در یک نگاه.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile icon={Gauge} label="انجام به‌موقع (۹۰ روز)" value={onTime === null ? '—' : `${fa(onTime)}٪`} hint={`${fa(data.onTime90Days)} از ${fa(data.completed90Days)} فعالیت انجام‌شده`} tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50" />
        <Tile icon={ListTodo} label="فعالیت‌های باز" value={fa(data.open)} hint="در انتظار انجام یا در حال اجرا" tone="bg-sky-50 text-sky-600 dark:bg-sky-950/50" />
        <Tile icon={ClockAlert} label="فعالیت‌های معوق" value={fa(data.overdue)} hint={data.open > 0 ? `${fa(pct(data.overdue, data.open) ?? 0)}٪ از فعالیت‌های باز` : 'فعالیت بازی نیست'} tone="bg-rose-50 text-rose-600 dark:bg-rose-950/50" />
        <Tile icon={ClipboardCheck} label="در انتظار تأیید" value={fa(data.inReview)} hint="ارسال‌شده برای بازبینی" tone="bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50" />
        {data.slaTracked > 0 && (
          <Tile icon={AlertTriangle} label="نقض SLA (۳۰ روز)" value={fa(data.slaBreached30Days)} hint={`از ${fa(data.slaTracked)} فعالیت دارای SLA`} tone="bg-amber-50 text-amber-600 dark:bg-amber-950/50" />
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard className="p-5">
          <h3 className="mb-1 flex items-center gap-2 text-sm font-extrabold text-slate-800 dark:text-slate-100"><TrendingUp className="h-4 w-4 text-emerald-600" /> روند ۸ هفتهٔ اخیر</h3>
          <p className="mb-3 text-xs text-slate-500">درصد فعالیت‌های انجام‌شدهٔ هر هفته که تا مهلت تمام شدند</p>
          {points.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">در این هفته‌ها فعالیتی تمام نشده است.</p>
          ) : (
            <>
              <svg viewBox={`-6 -6 ${w + 12} ${h + 12}`} className="w-full" role="img" aria-label="روند انجام به‌موقع">
                <polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#059669" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
                {points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="#059669" />)}
              </svg>
              <div className="mt-2 flex justify-between text-[11px] text-slate-500"><span>هفتهٔ جاری</span><span>از {faDay(data.trend[0].weekStart)}</span></div>
            </>
          )}
        </AdminCard>
        <AdminCard className="p-5">
          <h3 className="mb-3 text-sm font-extrabold text-slate-800 dark:text-slate-100">بیشترین فعالیت معوق به تفکیک مسئول</h3>
          {data.mostOverdue.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">فعالیت معوقی وجود ندارد.</p>
          ) : (
            <ul className="space-y-3">
              {data.mostOverdue.map((p) => (
                <li key={p.userId} className="flex items-center gap-3 text-sm">
                  <span className="w-32 shrink-0 truncate font-semibold text-slate-700 dark:text-slate-200" title={p.name}>{p.name || '—'}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-rose-500" style={{ width: `${(p.overdue / maxOverdue) * 100}%` }} /></div>
                  <span className="w-28 text-xs text-slate-500">{fa(p.overdue)} معوق از {fa(p.open)} باز</span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>
    </div>
  );
};
