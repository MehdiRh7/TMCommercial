import React from 'react';
import { AlertTriangle, ClockAlert, Gauge, Hourglass, TrendingUp } from 'lucide-react';
import { AdminCard } from '../components/admin/AdminUi';
import { toPersianDigits as fa } from '../utils/helpers';
import { NewFeatureFrame } from './PreviewMark';
import { AT_RISK, STUCK_APPROVALS, TREND, UNITS } from './mockData';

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

const barTone = (v: number) => (v >= 90 ? 'bg-emerald-500' : v >= 80 ? 'bg-amber-500' : 'bg-rose-500');

export const ExecutiveDashboard: React.FC = () => {
  const w = 320, h = 90, step = w / (TREND.length - 1);
  const pts = TREND.map((v, i) => `${w - i * step},${h - ((v - 60) / 40) * h}`).join(' ');
  return (
    <div className="w-full space-y-4" dir="rtl">
      <NewFeatureFrame title="داشبورد اجرایی">
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">داشبورد اجرایی</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">وضعیت کل سازمان در یک نگاه؛ بدون فیلتر و بدون ساخت گزارش.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile icon={Gauge} label="انجام به‌موقع" value={`${fa(87)}٪`} hint={`${fa(8)}٪ بهتر از ماه قبل`} tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50" />
            <Tile icon={ClockAlert} label="فعالیت‌های معوق" value={fa(36)} hint={`${fa(12)} مورد در بازرگانی`} tone="bg-rose-50 text-rose-600 dark:bg-rose-950/50" />
            <Tile icon={AlertTriangle} label="نقض SLA این ماه" value={fa(5)} hint={`از ${fa(212)} درخواست`} tone="bg-amber-50 text-amber-600 dark:bg-amber-950/50" />
            <Tile icon={Hourglass} label="میانگین انتظار تأیید" value={`${fa(2.4)} روز`} hint={`${fa(4)} مورد بیش از ۲ روز`} tone="bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50" />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <AdminCard className="p-5 lg:col-span-2">
              <h3 className="mb-4 text-sm font-extrabold text-slate-800 dark:text-slate-100">انجام به‌موقع به تفکیک واحد</h3>
              <ul className="space-y-3">
                {UNITS.map((u) => (
                  <li key={u.name} className="flex items-center gap-3 text-sm">
                    <span className="w-32 shrink-0 font-semibold text-slate-700 dark:text-slate-200">{u.name}</span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div className={`h-full rounded-full ${barTone(u.onTime)}`} style={{ width: `${u.onTime}%` }} />
                    </div>
                    <span className="w-10 text-left font-bold text-slate-800 dark:text-slate-100">{fa(u.onTime)}٪</span>
                    <span className="w-24 text-xs text-slate-500">{fa(u.overdue)} معوق</span>
                  </li>
                ))}
              </ul>
            </AdminCard>
            <AdminCard className="p-5">
              <h3 className="mb-1 flex items-center gap-2 text-sm font-extrabold text-slate-800 dark:text-slate-100"><TrendingUp className="h-4 w-4 text-emerald-600" /> روند ۸ هفتهٔ اخیر</h3>
              <p className="mb-3 text-xs text-slate-500">درصد انجام به‌موقع</p>
              <svg viewBox={`-6 -6 ${w + 12} ${h + 12}`} className="w-full" role="img" aria-label="روند انجام به‌موقع">
                <polyline points={pts} fill="none" stroke="#059669" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
                {TREND.map((v, i) => <circle key={i} cx={w - i * step} cy={h - ((v - 60) / 40) * h} r="3.5" fill="#059669" />)}
              </svg>
              <div className="mt-2 flex justify-between text-[11px] text-slate-500"><span>هفتهٔ پیش</span><span>۸ هفته قبل</span></div>
            </AdminCard>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <AdminCard className="p-5">
              <h3 className="mb-3 text-sm font-extrabold text-slate-800 dark:text-slate-100">تأییدهای معطل‌مانده</h3>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {STUCK_APPROVALS.map((s) => (
                  <li key={s.title} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div><p className="font-semibold text-slate-800 dark:text-slate-100">{s.title}</p><p className="text-xs text-slate-500">نزد {s.who}</p></div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${s.days >= 4 ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50'}`}>{fa(s.days)} روز</span>
                  </li>
                ))}
              </ul>
            </AdminCard>
            <AdminCard className="p-5">
              <h3 className="mb-3 text-sm font-extrabold text-slate-800 dark:text-slate-100">پروژه‌های در معرض تأخیر</h3>
              <ul className="space-y-3">
                {AT_RISK.map((p) => (
                  <li key={p.name} className="text-sm">
                    <div className="mb-1 flex justify-between"><span className="font-semibold text-slate-800 dark:text-slate-100">{p.name}</span><span className="text-xs font-bold text-rose-600">{fa(p.delay)} روز تأخیر</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${p.progress}%` }} /></div>
                    <p className="mt-1 text-xs text-slate-500">پیشرفت {fa(p.progress)}٪</p>
                  </li>
                ))}
              </ul>
            </AdminCard>
          </div>
        </div>
      </NewFeatureFrame>
    </div>
  );
};
