import React, { useState } from 'react';
import { Hand, Inbox, Undo2 } from 'lucide-react';
import { AdminCard, SegmentedTabs, PrimaryButton, SecondaryButton } from '../components/admin/AdminUi';
import { toPersianDigits as fa } from '../utils/helpers';
import { NewFeatureFrame } from './PreviewMark';
import { POOL, faDate, type PoolTask } from './mockData';

const pr: Record<PoolTask['priority'], string> = { بالا: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50', متوسط: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50', پایین: 'bg-slate-100 text-slate-600 dark:bg-slate-800' };
const MY_FREE_H = 12;

export const TaskPool: React.FC = () => {
  const [pool, setPool] = useState<PoolTask[]>(POOL);
  const [mine, setMine] = useState<PoolTask[]>([]);
  const [tab, setTab] = useState<'pool' | 'mine'>('pool');
  const [msg, setMsg] = useState('');
  const takenH = mine.reduce((s, t) => s + t.hours, 0);
  const take = (t: PoolTask) => {
    setPool((p) => p.filter((x) => x.id !== t.id)); setMine((m) => [t, ...m]);
    setMsg(`«${t.title}» به شما سپرده شد و از استخر برداشته شد؛ دیگران دیگر آن را نمی‌بینند.`);
  };
  const giveBack = (t: PoolTask) => { setMine((m) => m.filter((x) => x.id !== t.id)); setPool((p) => [...p, t]); setMsg('به استخر برگشت.'); };
  return (
    <div className="w-full space-y-4" dir="rtl">
      <NewFeatureFrame title="استخر فعالیت‌ها">
        <div className="space-y-4">
          <AdminCard className="p-5">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><Inbox className="h-6 w-6 text-indigo-600" /> استخر فعالیت‌ها</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">مدیر کار را بدون تعیین مسئول در استخر می‌گذارد؛ هر کسی که وقت دارد آن را برمی‌دارد. اولین نفر برنده است و فعالیت فوراً مال او می‌شود.</p>
          </AdminCard>
          <AdminCard className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedTabs tabs={[{ id: 'pool', label: `در استخر (${fa(pool.length)})`, icon: Inbox }, { id: 'mine', label: `برداشته‌های من (${fa(mine.length)})`, icon: Hand }]} active={tab} onChange={setTab} />
              <p className="text-xs text-slate-500">ظرفیت آزاد شما این هفته: <b className={takenH > MY_FREE_H ? 'text-rose-600' : 'text-emerald-600'}>{fa(Math.max(0, MY_FREE_H - takenH))} ساعت</b></p>
            </div>
            {msg && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">{msg}</p>}
            <ul className="space-y-3">
              {(tab === 'pool' ? pool : mine).map((t) => {
                const over = tab === 'pool' && t.hours > MY_FREE_H - takenH;
                return (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <div className="min-w-[16rem] flex-1">
                      <p className="font-bold text-slate-900 dark:text-white">{t.title}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className={`rounded-full px-2 py-0.5 font-extrabold ${pr[t.priority]}`}>{t.priority}</span>
                        <span>{t.type}</span><span>· برآورد {fa(t.hours)} ساعت</span><span>· مهلت {faDate(t.due)}</span><span>· {t.unit}</span><span>· گذاشته‌شده توسط {t.by}</span>
                      </p>
                      {t.note && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">«{t.note}»</p>}
                      {over && <p className="mt-1 text-xs font-bold text-amber-600">برآورد بیش از ظرفیت آزاد شماست؛ با برداشتن، بار شما از ظرفیت می‌گذرد.</p>}
                    </div>
                    {tab === 'pool' ? <PrimaryButton onClick={() => take(t)}><Hand className="ml-1 inline h-4 w-4" /> برمی‌دارم و شروع می‌کنم</PrimaryButton>
                      : <SecondaryButton onClick={() => giveBack(t)}><Undo2 className="ml-1 inline h-4 w-4" /> برگرداندن به استخر</SecondaryButton>}
                  </li>
                );
              })}
              {(tab === 'pool' ? pool : mine).length === 0 && <li className="py-8 text-center text-sm text-slate-500">{tab === 'pool' ? 'استخر خالی است.' : 'هنوز چیزی برنداشته‌اید.'}</li>}
            </ul>
          </AdminCard>
        </div>
      </NewFeatureFrame>
    </div>
  );
};
