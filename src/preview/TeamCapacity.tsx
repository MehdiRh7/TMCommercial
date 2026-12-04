import React, { useMemo, useState } from 'react';
import { Gauge, Sparkles } from 'lucide-react';
import { AdminCard, SegmentedTabs, inputClass } from '../components/admin/AdminUi';
import { toPersianDigits as fa } from '../utils/helpers';
import { NewFeatureFrame } from './PreviewMark';
import { SUBORDINATES } from './mockData';

export const TeamCapacity: React.FC = () => {
  const [level, setLevel] = useState<'all' | 'direct'>('all');
  const [need, setNeed] = useState(8);
  const rows = useMemo(() => SUBORDINATES.filter((s) => level === 'all' || s.level === 'مستقیم')
    .map((s) => ({ ...s, free: s.capacityH - s.remainingH, util: Math.round((s.remainingH / s.capacityH) * 100) }))
    .sort((a, b) => b.free - a.free), [level]);
  const best = rows.find((r) => r.free >= need);
  const tone = (u: number) => (u > 100 ? 'bg-rose-500' : u >= 85 ? 'bg-amber-500' : 'bg-emerald-500');
  return (
    <div className="w-full space-y-4" dir="rtl">
      <NewFeatureFrame title="ظرفیت زیرمجموعه‌ها">
        <div className="space-y-4">
          <AdminCard className="p-5">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><Gauge className="h-6 w-6 text-indigo-600" /> ظرفیت زیرمجموعه‌ها</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">هر مدیر فقط افراد زیر دست خودش را می‌بیند: چند فعالیت باز دارند، چند ساعت کار مانده، ظرفیت هفته چقدر است و چه‌قدر جا برای کار جدید هست.</p>
          </AdminCard>
          <AdminCard className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedTabs tabs={[{ id: 'all', label: 'همهٔ زیرمجموعه‌ها' }, { id: 'direct', label: 'فقط مستقیم' }].map((t) => ({ ...t, icon: Gauge }))} active={level} onChange={setLevel} />
              <label className="flex items-center gap-2 text-sm">کار جدید با برآورد
                <select className={inputClass} style={{ width: '6.5rem' }} value={need} onChange={(e) => setNeed(Number(e.target.value))}>{[2, 4, 8, 16, 24].map((h) => <option key={h} value={h}>{fa(h)} ساعت</option>)}</select>
              </label>
            </div>
            {best ? (
              <p className="flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-2 text-sm font-bold text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200"><Sparkles className="h-4 w-4" /> پیشنهاد: {best.name} ({fa(best.free)} ساعت جای خالی، بعد از سپردن {fa(Math.round(((best.remainingH + need) / best.capacityH) * 100))}٪ پر می‌شود)</p>
            ) : <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700 dark:bg-rose-950/40">هیچ‌کس برای {fa(need)} ساعت کار جای کافی ندارد؛ بهتر است کار در استخر یا هفتهٔ بعد گذاشته شود.</p>}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-slate-200 text-right text-xs text-slate-500 dark:border-slate-800"><th className="py-2 font-bold">فرد</th><th className="font-bold">فعالیت باز</th><th className="font-bold">کار باقی‌مانده</th><th className="font-bold">ظرفیت هفته</th><th className="w-64 font-bold">میزان پُری</th><th className="font-bold">جای خالی</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.name} className={`border-b border-slate-100 dark:border-slate-800/70 ${best?.name === r.name ? 'bg-indigo-50/50 dark:bg-indigo-950/20' : ''}`}>
                      <td className="py-3"><p className="font-semibold text-slate-800 dark:text-slate-100">{r.name}</p><p className="text-[11px] text-slate-500">{r.post} · {r.level}</p></td>
                      <td><div className="flex items-center gap-2"><span className="font-bold">{fa(r.open)}</span>{r.overdue > 0 && <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:bg-rose-950/50">{fa(r.overdue)} معوق</span>}</div></td>
                      <td>{fa(r.remainingH)} ساعت</td><td>{fa(r.capacityH)} ساعت</td>
                      <td><div className="flex items-center gap-2"><div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={`h-full rounded-full ${tone(r.util)}`} style={{ width: `${Math.min(100, r.util)}%` }} /></div><span className="w-10 text-xs font-bold">{fa(r.util)}٪</span></div></td>
                      <td className={`font-extrabold ${r.free < 0 ? 'text-rose-600' : r.free >= need ? 'text-emerald-600' : 'text-slate-700 dark:text-slate-200'}`}>{r.free < 0 ? `${fa(-r.free)} ساعت اضافه` : `${fa(r.free)} ساعت`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AdminCard>
        </div>
      </NewFeatureFrame>
    </div>
  );
};
