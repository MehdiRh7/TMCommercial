import React from 'react';
import { Link2, Target } from 'lucide-react';
import { AdminCard } from '../components/admin/AdminUi';
import { toPersianDigits as fa } from '../utils/helpers';
import { NewFeatureFrame } from './PreviewMark';
import { OKRS, type KeyResult } from './mockData';

const krPct = (k: KeyResult) => Math.max(0, Math.min(100, Math.round(((k.now - k.from) / (k.to - k.from)) * 100)));
const tone = (p: number) => (p >= 70 ? 'bg-emerald-500' : p >= 40 ? 'bg-amber-500' : 'bg-rose-500');

export const OkrView: React.FC = () => (
  <div className="w-full space-y-4" dir="rtl">
    <NewFeatureFrame title="اهداف و نتایج کلیدی (OKR)">
      <div className="space-y-4">
        <AdminCard className="p-5">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><Target className="h-6 w-6 text-indigo-600" /> اهداف و نتایج کلیدی</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">هر هدف سازمانی به چند نتیجهٔ قابل‌اندازه‌گیری و فعالیت‌های واقعی وصل است؛ پیشرفت از روی انجام همان فعالیت‌ها و مقدار فعلی محاسبه می‌شود.</p>
        </AdminCard>
        {OKRS.map((o) => {
          const avg = Math.round(o.krs.reduce((s, k) => s + krPct(k), 0) / o.krs.length);
          return (
            <AdminCard key={o.id} className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{o.title}</h3><p className="text-xs text-slate-500">مسئول: {o.owner} · {o.unit}</p></div>
                <div className="w-48"><div className="mb-1 flex justify-between text-xs font-bold"><span>پیشرفت هدف</span><span>{fa(avg)}٪</span></div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={`h-full rounded-full ${tone(avg)}`} style={{ width: `${avg}%` }} /></div></div>
              </div>
              <ul className="space-y-3">
                {o.krs.map((k) => { const p = krPct(k); return (
                  <li key={k.text} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">{k.text}</span>
                      <span className="text-xs text-slate-500">{fa(k.from)} ← <b className="text-slate-800 dark:text-slate-100">{fa(k.now)}</b> ← هدف {fa(k.to)} {k.unit}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className={`h-full rounded-full ${tone(p)}`} style={{ width: `${p}%` }} /></div>
                      <span className="w-10 text-xs font-extrabold">{fa(p)}٪</span>
                    </div>
                    <p className="mt-2 flex items-center gap-1 text-xs text-indigo-700 dark:text-indigo-300"><Link2 className="h-3.5 w-3.5" /> {fa(k.done)} از {fa(k.tasks)} فعالیت متصل انجام شده</p>
                  </li>); })}
              </ul>
            </AdminCard>
          );
        })}
      </div>
    </NewFeatureFrame>
  </div>
);
