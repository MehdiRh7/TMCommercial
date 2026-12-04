import React, { useState } from 'react';
import { CalendarClock, Check, Send, X } from 'lucide-react';
import { AdminCard, PrimaryButton, SecondaryButton, SegmentedTabs, inputClass } from '../components/admin/AdminUi';
import { toPersianDigits as fa } from '../utils/helpers';
import { NewFeatureFrame } from './PreviewMark';
import { EXT_REQS, daysAgo, faDate, type ExtReq } from './mockData';

const badge: Record<ExtReq['status'], string> = {
  pending: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50',
  approved: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50',
  rejected: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50',
};
const label: Record<ExtReq['status'], string> = { pending: 'در انتظار تصمیم', approved: 'تأیید شد', rejected: 'رد شد' };

export const ExtensionRequests: React.FC = () => {
  const [tab, setTab] = useState<'mine' | 'inbox'>('inbox');
  const [list, setList] = useState<ExtReq[]>(EXT_REQS);
  const [days, setDays] = useState(3);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [sent, setSent] = useState(false);
  const mine = list.filter((r) => r.by === 'سارا محمدی');
  const inbox = list.filter((r) => r.creator === 'مدیر مالی' || r.creator === 'مدیر حقوقی' || r.status !== 'pending');
  const decide = (id: number, status: 'approved' | 'rejected') => setList((l) => l.map((r) => (r.id === id ? { ...r, status, note: notes[id] || (status === 'approved' ? 'تأیید شد.' : 'رد شد.') } : r)));
  const send = () => {
    if (reason.trim().length < 5) return;
    setList((l) => [{ id: Date.now(), task: 'تهیه پیش‌نویس گزارش سالانه', by: 'سارا محمدی', creator: 'مدیر مالی', oldDue: daysAgo(-3), newDue: daysAgo(-3 - days), reason, at: new Date(), status: 'pending' }, ...l]);
    setReason(''); setSent(true); setTab('mine');
  };
  return (
    <div className="w-full space-y-4" dir="rtl">
      <NewFeatureFrame title="درخواست مهلت بیشتر">
        <div className="space-y-4">
          <AdminCard className="p-5">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><CalendarClock className="h-6 w-6 text-indigo-600" /> درخواست مهلت بیشتر</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">مسئول با دلیل مهلت بیشتر می‌خواهد و سازندهٔ فعالیت تأیید یا رد می‌کند؛ مهلت فقط با تأیید تغییر می‌کند و همه‌چیز ثبت می‌ماند.</p>
          </AdminCard>
          <AdminCard className="space-y-3 p-5">
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">نمونه: داخل جزئیات فعالیت، برای مسئول (سارا محمدی)</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">فعالیت «تهیه پیش‌نویس گزارش سالانه» · مهلت فعلی: <b>{faDate(daysAgo(-3))}</b></p>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span>مهلت جدید: بعد از</span>
              <select className={inputClass} style={{ width: '7rem' }} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="روز">
                {[1, 2, 3, 5, 7, 10, 14].map((d) => <option key={d} value={d}>{fa(d)} روز</option>)}
              </select>
              <span className="text-xs text-slate-500">← {faDate(daysAgo(-3 - days))}</span>
            </div>
            <textarea className={inputClass} rows={2} placeholder="دلیل درخواست (الزامی)…" value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="flex items-center gap-3">
              <PrimaryButton onClick={send} disabled={reason.trim().length < 5}><Send className="ml-1 inline h-4 w-4" /> ارسال درخواست به سازندهٔ فعالیت</PrimaryButton>
              {sent && <span className="text-xs font-bold text-emerald-600">ارسال شد؛ در برگهٔ «درخواست‌های من» دیده می‌شود.</span>}
            </div>
          </AdminCard>
          <AdminCard className="space-y-4 p-5">
            <SegmentedTabs tabs={[{ id: 'inbox', label: `برای تصمیم من (${fa(inbox.filter((r) => r.status === 'pending').length)})`, icon: Check }, { id: 'mine', label: 'درخواست‌های من', icon: Send }]} active={tab} onChange={setTab} />
            <ul className="space-y-3">
              {(tab === 'mine' ? mine : inbox).map((r) => (
                <li key={r.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><p className="font-bold text-slate-900 dark:text-white">{r.task}</p><p className="text-xs text-slate-500">{tab === 'inbox' ? `درخواست از ${r.by}` : `سازنده: ${r.creator}`} · {faDate(r.at)}</p></div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${badge[r.status]}`}>{label[r.status]}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">مهلت: <s className="text-slate-400">{faDate(r.oldDue)}</s> ← <b className="text-indigo-700 dark:text-indigo-300">{faDate(r.newDue)}</b> <span className="text-xs text-slate-500">({fa(Math.round((r.newDue.getTime() - r.oldDue.getTime()) / 86_400_000))} روز بیشتر)</span></p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">دلیل: {r.reason}</p>
                  {r.note && r.status !== 'pending' && <p className="mt-1 text-xs text-slate-500">پاسخ سازنده: {r.note}</p>}
                  {tab === 'inbox' && r.status === 'pending' && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <input className={inputClass} style={{ width: '16rem' }} placeholder="توضیح (اختیاری)" value={notes[r.id] || ''} onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))} />
                      <PrimaryButton onClick={() => decide(r.id, 'approved')}><Check className="ml-1 inline h-4 w-4" /> تأیید و تغییر مهلت</PrimaryButton>
                      <SecondaryButton onClick={() => decide(r.id, 'rejected')}><X className="ml-1 inline h-4 w-4" /> رد</SecondaryButton>
                    </div>
                  )}
                </li>
              ))}
              {(tab === 'mine' ? mine : inbox).length === 0 && <li className="py-8 text-center text-sm text-slate-500">موردی نیست.</li>}
            </ul>
          </AdminCard>
        </div>
      </NewFeatureFrame>
    </div>
  );
};
