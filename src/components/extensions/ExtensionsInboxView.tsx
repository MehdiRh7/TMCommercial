import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { AdminCard, Notice } from '../admin/AdminUi';
import { userErrorMessage } from '../../utils/errorMessages';
import { toPersianDigits as fa } from '../../utils/helpers';
import { listExtensions, type ExtensionRequest } from '../../services/extensionApi';
import { ExtensionCard } from './ExtensionCard';

/** «درخواست‌های مهلت»: the requests waiting for the viewer's decision, and the ones the viewer made. */
export const ExtensionsInboxView: React.FC<{ currentUserId: string; onChanged?: () => void }> = ({ currentUserId, onChanged }) => {
  const [tab, setTab] = useState<'decide' | 'mine'>('decide');
  const [items, setItems] = useState<ExtensionRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    listExtensions(tab).then(setItems).catch((e) => setError(userErrorMessage(e, 'درخواست‌ها بارگذاری نشد.')));
  }, [tab]);
  useEffect(() => { setItems(null); load(); }, [load]);

  const waiting = tab === 'decide' ? items?.filter((r) => r.status === 'Pending').length : 0;
  return (
    <div className="w-full space-y-4" dir="rtl">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><CalendarClock className="h-6 w-6 text-indigo-600" /> درخواست‌های مهلت</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">مسئول فعالیت مهلت بیشتر می‌خواهد و سازندهٔ فعالیت تأیید یا رد می‌کند؛ با تأیید، مهلت فعالیت خودکار تغییر می‌کند.</p>
      </div>
      <div className="flex gap-2 text-sm">
        {([['decide', 'منتظر تصمیم من'], ['mine', 'درخواست‌های من']] as const).map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-full px-4 py-1.5 font-bold cursor-pointer ${tab === key ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>
            {label}{key === 'decide' && waiting ? ` (${fa(waiting)})` : ''}
          </button>
        ))}
      </div>
      {error && <Notice type="error">{error}</Notice>}
      <AdminCard className="space-y-3 p-4">
        {!items && !error && <div className="py-8 text-center text-sm text-slate-500">در حال بارگذاری…</div>}
        {items && items.length === 0 && <div className="py-8 text-center text-sm text-slate-500">درخواستی وجود ندارد.</div>}
        {items?.map((r) => <ExtensionCard key={r.id} request={r} currentUserId={currentUserId} showTask onChanged={() => { load(); onChanged?.(); }} />)}
      </AdminCard>
    </div>
  );
};
