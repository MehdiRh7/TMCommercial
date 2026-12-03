import React, { useState } from 'react';
import { Building2, ShieldCheck, Users } from 'lucide-react';
import { AdminCard, SegmentedTabs } from '../components/admin/AdminUi';
import { toPersianDigits as fa } from '../utils/helpers';
import { NewFeatureFrame } from './PreviewMark';
import { PEOPLE_PERF, UNITS_PERF } from './mockData';

const pill = (v: number, good: number, mid: number) => (v >= good ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50' : v >= mid ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50');

export const PerformanceReport: React.FC = () => {
  const [mode, setMode] = useState<'units' | 'people'>('units');
  const rows = (mode === 'units' ? UNITS_PERF : PEOPLE_PERF) as { name: string; unit?: string; done: number; onTime: number; avgDays: number; returned: number; load?: number }[];
  return (
    <div className="w-full space-y-4" dir="rtl">
      <NewFeatureFrame title="گزارش عملکرد">
        <AdminCard className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-xl font-extrabold text-slate-900 dark:text-white">گزارش عملکرد</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">بر پایهٔ داده‌های واقعی: مهلت‌ها، زمان انجام و برگشت از بازبینی.</p></div>
            <SegmentedTabs tabs={[{ id: 'units', label: 'واحدها', icon: Building2 }, { id: 'people', label: 'افراد', icon: Users }]} active={mode} onChange={setMode} />
          </div>
          <p className="flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200">
            <ShieldCheck className="h-4 w-4 shrink-0" /> این گزارش فقط برای مدیران است و هر مدیر فقط واحد و افراد زیرمجموعهٔ خودش را می‌بیند. معیارها برای همه شفاف است.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 text-right text-xs text-slate-500 dark:border-slate-800">
                <th className="py-2 font-bold">{mode === 'units' ? 'واحد' : 'نام'}</th><th className="font-bold">انجام‌شده</th><th className="font-bold">به‌موقع</th><th className="font-bold">میانگین زمان</th><th className="font-bold">برگشت از بازبینی</th>{mode === 'people' && <th className="font-bold">بار کاری</th>}
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.name} className="border-b border-slate-100 dark:border-slate-800/70">
                    <td className="py-3"><p className="font-semibold text-slate-800 dark:text-slate-100">{r.name}</p>{r.unit && <p className="text-[11px] text-slate-500">{r.unit}</p>}</td>
                    <td className="font-bold">{fa(r.done)}</td>
                    <td><span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${pill(r.onTime, 90, 80)}`}>{fa(r.onTime)}٪</span></td>
                    <td>{fa(r.avgDays)} روز</td>
                    <td><span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${pill(100 - r.returned * 3, 85, 70)}`}>{fa(r.returned)}٪</span></td>
                    {mode === 'people' && <td><div className="flex items-center gap-2"><div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={`h-full ${r.load! > 90 ? 'bg-rose-500' : 'bg-indigo-500'}`} style={{ width: `${r.load}%` }} /></div><span className="text-xs">{fa(r.load!)}٪</span></div></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminCard>
      </NewFeatureFrame>
    </div>
  );
};
