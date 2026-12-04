import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import type { Task } from '../../types';
import { Field, Notice, PrimaryButton, SecondaryButton, inputClass } from '../admin/AdminUi';
import { JalaliDatePicker } from '../JalaliDatePicker';
import { showToast } from '../../utils/toast';
import { userErrorMessage } from '../../utils/errorMessages';
import { listTaskExtensions, requestExtension, type ExtensionRequest } from '../../services/extensionApi';
import { ExtensionCard } from './ExtensionCard';

/** In a task's detail: the requests for more time, and (for the responsible person) the form to ask for it. */
export const TaskExtensionBox: React.FC<{
  task: Task;
  currentUserId: string;
  /** The viewer is responsible for the task and did not create it. */
  canRequest: boolean;
  refreshKey?: number;
  /** The due date may have moved: the task is read again. */
  onChanged?: () => void;
}> = ({ task, currentUserId, canRequest, refreshKey, onChanged }) => {
  const [items, setItems] = useState<ExtensionRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(false);
  const [date, setDate] = useState<string | undefined>();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    listTaskExtensions(task.id).then(setItems).catch((e) => setError(userErrorMessage(e, 'درخواست‌های مهلت بارگذاری نشد.')));
  }, [task.id]);
  useEffect(() => { setItems(null); setError(null); setForm(false); load(); }, [load, refreshKey]);

  const finished = task.status === 'completed';
  const hasPending = !!items?.some((r) => r.status === 'Pending');
  if (error) return <Notice type="error">{error}</Notice>;
  if (!items || (items.length === 0 && (!canRequest || finished))) return null;

  const submit = async () => {
    if (!date) return;
    setBusy(true);
    try {
      await requestExtension(task.id, date, reason);
      showToast('درخواست مهلت ثبت شد.', 'ok');
      setForm(false); setReason(''); setDate(undefined);
      load();
    } catch (e) {
      showToast(userErrorMessage(e, 'درخواست ثبت نشد.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <h4 className="flex items-center gap-1.5 text-sm font-bold"><CalendarClock className="h-4 w-4 text-indigo-600" /> درخواست مهلت بیشتر</h4>
      {items.map((r) => <ExtensionCard key={r.id} request={r} currentUserId={currentUserId} onChanged={() => { load(); onChanged?.(); }} />)}
      {canRequest && !finished && !hasPending && !form && (
        <SecondaryButton type="button" onClick={() => setForm(true)}>درخواست مهلت بیشتر</SecondaryButton>
      )}
      {form && (
        <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <Field label="مهلت درخواستی" required><JalaliDatePicker value={date} onChange={setDate} ariaLabel="مهلت درخواستی" /></Field>
          <Field label="دلیل" required><textarea className={inputClass} rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div className="flex gap-2">
            <PrimaryButton type="button" disabled={busy || !date || !reason.trim()} onClick={submit}>ارسال درخواست</PrimaryButton>
            <SecondaryButton type="button" onClick={() => setForm(false)}>بازگشت</SecondaryButton>
          </div>
        </div>
      )}
    </div>
  );
};
