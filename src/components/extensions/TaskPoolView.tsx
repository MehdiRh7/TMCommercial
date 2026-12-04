import React, { useCallback, useEffect, useState } from 'react';
import { Hand } from 'lucide-react';
import { AdminCard, Notice, PrimaryButton, SecondaryButton } from '../admin/AdminUi';
import { userErrorMessage } from '../../utils/errorMessages';
import { showToast } from '../../utils/toast';
import { toPersianDigits as fa } from '../../utils/helpers';
import { claimPoolTask, listPool, releasePoolTask, withdrawFromPool, type PoolScope, type PoolTask } from '../../services/poolApi';
import { faDay } from './ExtensionCard';

const PRIORITY = { Low: 'کم', Medium: 'متوسط', High: 'زیاد' } as const;
const hours = (m: number) => `${fa(Math.floor(m / 60))}:${fa(String(m % 60).padStart(2, '0'))}`;
const TABS: [PoolScope, string][] = [['open', 'آزاد برای برداشتن'], ['claimed', 'برداشته‌شده توسط من'], ['posted', 'گذاشته‌شده توسط من']];

/** «استخر فعالیت‌ها»: tasks put up by their creator that nobody holds yet; whoever has free hands takes one. */
export const TaskPoolView: React.FC<{ currentUserId: string; onChanged?: () => void }> = ({ currentUserId, onChanged }) => {
  const [tab, setTab] = useState<PoolScope>('open');
  const [items, setItems] = useState<PoolTask[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    listPool(tab).then(setItems).catch((e) => setError(userErrorMessage(e, 'استخر بارگذاری نشد.')));
  }, [tab]);
  useEffect(() => { setItems(null); load(); }, [load]);

  const run = async (id: string, action: () => Promise<void>) => {
    setBusy(id);
    try { await action(); load(); onChanged?.(); } catch (e) { showToast(userErrorMessage(e, 'انجام نشد.'), 'error'); load(); } finally { setBusy(null); }
  };

  const claim = (t: PoolTask) => run(t.taskId, async () => {
    const r = await claimPoolTask(t.taskId);
    showToast(r.overCapacity ? `فعالیت برداشته شد، اما با کارهای فعلی‌تان از یک هفتهٔ کاری بیشتر می‌شود (جای خالی قبلی: ${hours(Math.max(0, r.freeMinutesBefore))}).` : 'فعالیت به شما سپرده شد.', r.overCapacity ? 'info' : 'ok');
  });

  return (
    <div className="w-full space-y-4" dir="rtl">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><Hand className="h-6 w-6 text-indigo-600" /> استخر فعالیت‌ها</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">فعالیت‌هایی که سازنده‌شان برای هر فرد آزادی گذاشته است. هر که زودتر بردارد، مسئول آن می‌شود.</p>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-full px-4 py-1.5 font-bold cursor-pointer ${tab === key ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>{label}</button>
        ))}
      </div>
      {error && <Notice type="error">{error}</Notice>}
      <AdminCard className="space-y-3 p-4">
        {!items && !error && <div className="py-8 text-center text-sm text-slate-500">در حال بارگذاری…</div>}
        {items && items.length === 0 && <div className="py-8 text-center text-sm text-slate-500">فعالیتی در این فهرست نیست. برای گذاشتن فعالیت در استخر، آن را (بدون مسئول) باز کنید و «گذاشتن در استخر» را بزنید.</div>}
        {items?.map((t) => (
          <div key={t.taskId} className="space-y-1.5 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">{t.title}</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] dark:bg-slate-800">اولویت {PRIORITY[t.priority]}</span>
              {t.estimatedMinutes ? <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-200">برآورد {hours(t.estimatedMinutes)}</span> : <span className="text-[11px] text-amber-600">بدون برآورد</span>}
              <span className="text-xs text-slate-500">مهلت {faDay(t.dueDate)} · گذاشته توسط {t.postedByName || '—'}</span>
            </div>
            {t.description && <p className="line-clamp-2 text-slate-600 dark:text-slate-300">{t.description}</p>}
            {t.claimedByName && <p className="text-xs text-emerald-700 dark:text-emerald-300">برداشته‌شده توسط {t.claimedByName}</p>}
            <div className="flex gap-2">
              {!t.claimedByUserId && <PrimaryButton type="button" disabled={busy === t.taskId} onClick={() => claim(t)}>برمی‌دارم</PrimaryButton>}
              {t.claimedByUserId === currentUserId && <SecondaryButton type="button" disabled={busy === t.taskId} onClick={() => run(t.taskId, async () => { await releasePoolTask(t.taskId); showToast('فعالیت به استخر برگشت.', 'ok'); })}>برگرداندن به استخر</SecondaryButton>}
              {!t.claimedByUserId && t.postedByUserId === currentUserId && <SecondaryButton type="button" disabled={busy === t.taskId} onClick={() => run(t.taskId, async () => { await withdrawFromPool(t.taskId); showToast('از استخر برداشته شد.', 'ok'); })}>پس‌گرفتن از استخر</SecondaryButton>}
            </div>
          </div>
        ))}
      </AdminCard>
    </div>
  );
};
