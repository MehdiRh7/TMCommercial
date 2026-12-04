import React, { useCallback, useEffect, useState } from 'react';
import { Hand } from 'lucide-react';
import { AdminCard, Field, Notice, PrimaryButton, SecondaryButton, inputClass } from '../admin/AdminUi';
import { JalaliDatePicker } from '../JalaliDatePicker';
import { getIranTodayISO } from '../../utils/jalali';
import { userErrorMessage } from '../../utils/errorMessages';
import { showToast } from '../../utils/toast';
import { toPersianDigits as fa } from '../../utils/helpers';
import { createPoolTask, claimPoolTask, listPool, releasePoolTask, withdrawFromPool, type PoolScope, type PoolTask } from '../../services/poolApi';
import { faDay } from './ExtensionCard';

const PRIORITY = { Low: 'کم', Medium: 'متوسط', High: 'زیاد' } as const;
const hours = (m: number) => `${fa(Math.floor(m / 60))}:${fa(String(m % 60).padStart(2, '0'))}`;
const TABS: [PoolScope, string][] = [['open', 'آزاد برای برداشتن'], ['claimed', 'برداشته‌شده توسط من'], ['posted', 'گذاشته‌شده توسط من']];

/** A new task straight into the pool: no responsible person needed, whoever takes it becomes responsible. */
const NewPoolTask: React.FC<{ onDone: () => void; onCancel: () => void }> = ({ onDone, onCancel }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [due, setDue] = useState<string | undefined>(getIranTodayISO());
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [hoursText, setHoursText] = useState('');
  const [busy, setBusy] = useState(false);
  const estimate = hoursText.trim() === '' ? undefined : Math.round(Number(hoursText) * 60);
  const bad = estimate !== undefined && (!Number.isFinite(estimate) || estimate < 1);
  return (
    <AdminCard className="space-y-3 p-4">
      <Field label="عنوان فعالیت" required><input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} /></Field>
      <Field label="توضیح"><textarea className={inputClass} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} /></Field>
      <div className="flex flex-wrap gap-4">
        <Field label="مهلت" required><JalaliDatePicker value={due} onChange={setDue} ariaLabel="مهلت" /></Field>
        <Field label="اولویت">
          <select className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value as 'Low' | 'Medium' | 'High')} aria-label="اولویت">
            <option value="Low">کم</option><option value="Medium">متوسط</option><option value="High">زیاد</option>
          </select>
        </Field>
        <Field label="برآورد (ساعت)" hint="برای هشدار ظرفیت برداشت‌کننده"><input type="number" min={0} step="0.5" className={inputClass} style={{ width: '7rem' }} value={hoursText} onChange={(e) => setHoursText(e.target.value)} /></Field>
      </div>
      <p className="text-xs text-slate-500">مسئولی انتخاب نمی‌شود؛ هر که بردارد مسئول آن می‌شود. شما سازندهٔ فعالیت می‌مانید.</p>
      <div className="flex gap-2">
        <PrimaryButton type="button" disabled={busy || bad || !title.trim() || !due} onClick={async () => {
          setBusy(true);
          try { await createPoolTask({ title, description, dueDate: due!, priority, estimatedMinutes: estimate }); showToast('فعالیت در استخر گذاشته شد.', 'ok'); onDone(); } catch (e) { showToast(userErrorMessage(e, 'ثبت نشد.'), 'error'); } finally { setBusy(false); }
        }}>گذاشتن در استخر</PrimaryButton>
        <SecondaryButton type="button" onClick={onCancel}>بازگشت</SecondaryButton>
      </div>
    </AdminCard>
  );
};

/** «استخر فعالیت‌ها»: tasks put up by their creator that nobody holds yet; whoever has free hands takes one. */
export const TaskPoolView: React.FC<{ currentUserId: string; onChanged?: () => void }> = ({ currentUserId, onChanged }) => {
  const [tab, setTab] = useState<PoolScope>('open');
  const [items, setItems] = useState<PoolTask[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><Hand className="h-6 w-6 text-indigo-600" /> استخر فعالیت‌ها</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">فعالیت‌هایی که سازنده‌شان برای هر فرد آزادی گذاشته است. هر که زودتر بردارد، مسئول آن می‌شود.</p>
        </div>
        <PrimaryButton type="button" onClick={() => setCreating(true)}>+ فعالیت جدید برای استخر</PrimaryButton>
      </div>
      {creating && <NewPoolTask onCancel={() => setCreating(false)} onDone={() => { setCreating(false); setTab('posted'); load(); onChanged?.(); }} />}
      <div className="flex flex-wrap gap-2 text-sm">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-full px-4 py-1.5 font-bold cursor-pointer ${tab === key ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>{label}</button>
        ))}
      </div>
      {error && <Notice type="error">{error}</Notice>}
      <AdminCard className="space-y-3 p-4">
        {!items && !error && <div className="py-8 text-center text-sm text-slate-500">در حال بارگذاری…</div>}
        {items && items.length === 0 && <div className="py-8 text-center text-sm text-slate-500">فعالیتی در این فهرست نیست. برای گذاشتن فعالیت در استخر، «فعالیت جدید برای استخر» را بزنید، یا فعالیتی که خودتان ساخته‌اید را باز کنید و «گذاشتن در استخر» را بزنید.</div>}
        {items?.map((t) => (
          <div key={t.taskId} className="space-y-1.5 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">{t.title}</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] dark:bg-slate-800">اولویت {PRIORITY[t.priority]}</span>
              {t.estimatedMinutes ? <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-200">برآورد {hours(t.estimatedMinutes)}</span> : <span className="text-[11px] text-amber-600">بدون برآورد</span>}
              <span className="text-xs text-slate-500">مهلت {faDay(t.dueDate)} · گذاشته توسط {t.postedByName || '—'}</span>
            </div>
            {t.description && <p className="line-clamp-2 text-slate-600 dark:text-slate-300">{t.description}</p>}
            {t.claimedByUserId === currentUserId && t.claimerStillResponsible === false && <p className="text-xs font-medium text-amber-700 dark:text-amber-300">مسئول این فعالیت دیگر شما نیستید؛ سازنده آن را به شخص دیگری داده است.</p>}
            {t.claimedByName && <p className="text-xs text-emerald-700 dark:text-emerald-300">برداشته‌شده توسط {t.claimedByName}</p>}
            <div className="flex gap-2">
              {!t.claimedByUserId && <PrimaryButton type="button" disabled={busy === t.taskId} onClick={() => claim(t)}>برمی‌دارم</PrimaryButton>}
              {t.claimedByUserId === currentUserId && <SecondaryButton type="button" disabled={busy === t.taskId} onClick={() => run(t.taskId, async () => { await releasePoolTask(t.taskId); showToast(t.claimerStillResponsible === false ? 'از فهرست شما حذف شد.' : 'فعالیت به استخر برگشت.', 'ok'); })}>{t.claimerStillResponsible === false ? 'حذف از فهرست من' : 'برگرداندن به استخر'}</SecondaryButton>}
              {!t.claimedByUserId && t.postedByUserId === currentUserId && <SecondaryButton type="button" disabled={busy === t.taskId} onClick={() => run(t.taskId, async () => { await withdrawFromPool(t.taskId); showToast('از استخر برداشته شد.', 'ok'); })}>پس‌گرفتن از استخر</SecondaryButton>}
            </div>
          </div>
        ))}
      </AdminCard>
    </div>
  );
};
