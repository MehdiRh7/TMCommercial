import React, { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { PrimaryButton, SecondaryButton, inputClass } from '../admin/AdminUi';
import { JalaliDatePicker } from '../JalaliDatePicker';
import { toPersianDigits as fa } from '../../utils/helpers';
import { gregorianToJalali } from '../../utils/jalali';
import { showToast } from '../../utils/toast';
import { userErrorMessage } from '../../utils/errorMessages';
import { approveExtension, cancelExtension, rejectExtension, type ExtensionRequest } from '../../services/extensionApi';

/** «۱۴۰۵/۰۳/۱۲» from an ISO date. */
export function faDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const j = gregorianToJalali(y, m, d);
  return fa(`${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}`);
}

const STATUS: Record<ExtensionRequest['status'], { text: string; cls: string }> = {
  Pending: { text: 'در انتظار پاسخ', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200' },
  Approved: { text: 'تأیید شد', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200' },
  Rejected: { text: 'رد شد', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200' },
  Cancelled: { text: 'لغو شد', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
};

/** One request, with the buttons its status and the viewer allow: cancel (the requester) or approve/reject (the task's creator). */
export const ExtensionCard: React.FC<{
  request: ExtensionRequest;
  currentUserId: string;
  showTask?: boolean;
  onChanged: () => void;
}> = ({ request: r, currentUserId, showTask, onChanged }) => {
  const [mode, setMode] = useState<'approve' | 'reject' | null>(null);
  const [date, setDate] = useState<string | undefined>(r.requestedDueDate);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = r.status === 'Pending';
  const canDecide = pending && r.decisionMakerUserId === currentUserId;
  const canCancel = pending && r.requestedByUserId === currentUserId;

  const run = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await action();
      showToast(done, 'ok');
      setMode(null);
      onChanged();
    } catch (e) {
      showToast(userErrorMessage(e, 'انجام نشد.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
      <div className="flex flex-wrap items-center gap-2">
        <CalendarClock className="h-4 w-4 text-indigo-600" />
        {showTask && <span className="font-bold">{r.taskTitle}</span>}
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS[r.status].cls}`}>{STATUS[r.status].text}</span>
        <span className="text-xs text-slate-500">{r.requestedByName || '—'} · از {faDay(r.currentDueDate)} به {faDay(r.requestedDueDate)}</span>
      </div>
      <p className="text-slate-700 dark:text-slate-200">«{r.reason}»</p>
      {r.status === 'Approved' && r.approvedDueDate && <p className="text-xs text-emerald-700 dark:text-emerald-300">مهلت جدید: {faDay(r.approvedDueDate)}{r.decisionNote ? ` — ${r.decisionNote}` : ''}</p>}
      {r.status === 'Rejected' && r.decisionNote && <p className="text-xs text-rose-700 dark:text-rose-300">دلیل رد: {r.decisionNote}</p>}
      {pending && !canDecide && !canCancel && r.decisionMakerName && <p className="text-xs text-slate-500">منتظر پاسخ {r.decisionMakerName}</p>}

      {canCancel && (
        <SecondaryButton type="button" disabled={busy} onClick={() => run(() => cancelExtension(r.id), 'درخواست لغو شد.')}>لغو درخواست</SecondaryButton>
      )}
      {canDecide && mode === null && (
        <div className="flex gap-2">
          <PrimaryButton type="button" onClick={() => setMode('approve')}>تأیید…</PrimaryButton>
          <SecondaryButton type="button" onClick={() => setMode('reject')}>رد…</SecondaryButton>
        </div>
      )}
      {canDecide && mode === 'approve' && (
        <div className="space-y-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs">مهلت جدید (حداکثر تاریخ درخواستی)</span>
            <JalaliDatePicker value={date} onChange={setDate} ariaLabel="مهلت جدید" />
          </div>
          <input className={inputClass} placeholder="توضیح (اختیاری)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          <div className="flex gap-2">
            <PrimaryButton type="button" disabled={busy || !date} onClick={() => run(() => approveExtension(r.id, date, note), 'مهلت تمدید شد.')}>ثبت تأیید</PrimaryButton>
            <SecondaryButton type="button" onClick={() => setMode(null)}>بازگشت</SecondaryButton>
          </div>
        </div>
      )}
      {canDecide && mode === 'reject' && (
        <div className="space-y-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
          <input className={inputClass} placeholder="دلیل رد (الزامی)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          <div className="flex gap-2">
            <PrimaryButton type="button" disabled={busy || !note.trim()} onClick={() => run(() => rejectExtension(r.id, note.trim()), 'درخواست رد شد.')}>ثبت رد</PrimaryButton>
            <SecondaryButton type="button" onClick={() => setMode(null)}>بازگشت</SecondaryButton>
          </div>
        </div>
      )}
    </div>
  );
};
