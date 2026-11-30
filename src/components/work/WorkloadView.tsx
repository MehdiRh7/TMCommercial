import React, { useCallback, useEffect, useState } from 'react';
import {
  AdminCard,
  Field,
  inputClass,
  Notice,
  toLatinDigits,
} from '../admin/AdminUi';
import { JalaliDatePicker } from '../JalaliDatePicker';
import { userErrorMessage } from '../../utils/errorMessages';
import { toPersianDigits } from '../../utils/helpers';
import { can } from '../../utils/permissions';
import { getSessionUser } from '../../services/nexusApi';
import { addDays, getWorkload, todayIso, WORK_PERMISSIONS } from '../../services/workApi';
import { PageHeader } from '../layout/PageHeader';
import { formatHm, formatMinutes } from './workShared';
import type { Workload } from './types';

/**
 * «بار کاری»: how much time each person logged and how much open work they carry against their capacity.
 * Time itself is logged only from a task's detail panel (TaskTimePanel); time managers see this overview.
 */
export const WorkloadView: React.FC = () => {
  const canViewAll = can(getSessionUser(), WORK_PERMISSIONS.viewAllTime);
  return (
    <div className="w-full" dir="rtl">
      <PageHeader title="بار کاری" subtitle="زمان ثبت‌شده و فعالیت‌های بازِ هر نفر، نسبت به ظرفیتش." />
      {canViewAll && <WorkloadPanel />}
    </div>
  );
};

const WorkloadPanel: React.FC = () => {
  const [from, setFrom] = useState<string | undefined>(addDays(todayIso(), -6));
  const [to, setTo] = useState<string | undefined>(todayIso());
  const [capacityHours, setCapacityHours] = useState('');
  const [data, setData] = useState<Workload | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    if (!from || !to) return;
    const capacity = capacityHours.trim() ? Math.round(Number(capacityHours) * 60) : undefined;
    getWorkload(from, to, capacity && capacity > 0 ? capacity : undefined)
      .then((w) => { setData(w); setError(''); })
      .catch((err) => setError(userErrorMessage(err, 'بار کاری خوانده نشد.')));
  }, [from, to, capacityHours]);
  useEffect(load, [load]);

  return (
    <AdminCard className="p-5 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Field label="از"><JalaliDatePicker value={from} onChange={setFrom} ariaLabel="از" /></Field>
        <Field label="تا"><JalaliDatePicker value={to} onChange={setTo} ariaLabel="تا" /></Field>
        <Field label="ظرفیت هفتگی هر نفر (ساعت)" hint={data ? `خالی: پیش‌فرض سامانه. ظرفیت هر نفر در این بازه: ${formatMinutes(data.capacityPerPersonMinutes)}` : undefined}>
          <input id="workload-capacity" className={inputClass} inputMode="numeric" dir="ltr" value={capacityHours} onChange={(e) => setCapacityHours(toLatinDigits(e.target.value))} />
        </Field>
      </div>
      {error && <Notice type="error">{error}</Notice>}
      {data && data.people.length === 0 && <p className="p-6 text-center text-sm text-slate-400">در این بازه کسی زمان یا فعالیت باز ندارد.</p>}
      {data && data.people.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700">
              <tr className="text-right text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <th className="px-3 py-2.5">نام</th><th className="px-3 py-2.5">زمان ثبت‌شده</th><th className="px-3 py-2.5">فعالیت باز</th><th className="px-3 py-2.5">برآورد باقی‌مانده</th><th className="px-3 py-2.5 w-56" title="زمان ثبت‌شده به‌علاوهٔ برآورد باقی‌مانده، نسبت به ظرفیت">اشغال ظرفیت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[...data.people].sort((a, b) => b.utilization - a.utilization).map((r) => {
                const pct = Math.round(r.utilization * 100);
                const tone = pct > 100 ? 'bg-rose-500' : pct > 80 ? 'bg-amber-500' : 'bg-emerald-500';
                return (
                  <tr key={r.user.id}>
                    <td className="px-3 py-2.5 font-bold text-slate-800 dark:text-slate-100">{r.user.displayName}</td>
                    <td className="px-3 py-2.5 tabular-nums">{formatHm(r.loggedMinutes)}</td>
                    <td className="px-3 py-2.5 tabular-nums">{toPersianDigits(r.openTasks)}</td>
                    <td className="px-3 py-2.5 tabular-nums">{formatHm(r.remainingEstimatedMinutes)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div className={`h-full ${tone}`} style={{ width: `${Math.min(100, pct)}%` }} /></div>
                        <span className="tabular-nums font-bold w-12 text-left">{toPersianDigits(pct)}٪</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminCard>
  );
};
