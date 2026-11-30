import React, { useEffect, useState } from 'react';
import { CornerUpRight, Lock, Split, User as UserIcon } from 'lucide-react';
import { STATUSES, type Task } from '../../types';
import { fetchTaskSplit } from '../../services/nexusApi';
import { approveSplitTask } from '../../services/taskFeaturesApi';
import { appConfirm } from '../../utils/appDialog';
import { showToast } from '../../utils/toast';
import { userErrorMessage } from '../../utils/errorMessages';
import { formatJalaliDay, formatToJalali, toPersianDigits } from '../../utils/helpers';

/**
 * The split side of the task detail. On a split task (تقسیم‌شده): a lock notice, how far its parts are and the parts
 * themselves, each one opening its own task. On a part: where it came from. The board carries only the marks; the
 * parts and the title of the source are read here, when the task is open (and again when the task changes).
 */
export const TaskSplitPanel: React.FC<{ task: Task; refreshKey?: number; onOpenTask?: (taskId: string) => void; canApprove?: boolean }> = ({ task, refreshKey, onOpenTask, canApprove }) => {
  const [info, setInfo] = useState(task.split);
  const [approving, setApproving] = useState(false);
  const marked = !!task.split;
  useEffect(() => {
    setInfo(task.split);
    if (!marked) return undefined;
    let cancelled = false;
    fetchTaskSplit(task.id).then((read) => { if (!cancelled && read) setInfo(read); }).catch(() => {});
    return () => { cancelled = true; };
  }, [task.id, task.status, marked, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!info) return null;
  const total = info.totalParts || info.parts.length;
  // Every part is done but the split task is not finished by itself: those who may split it approve first.
  const awaiting = !!info.splitAtUtc && total > 0 && info.completedParts === total && task.status !== 'completed';
  const approve = async () => {
    if (!(await appConfirm('همه‌ی بخش‌ها خاتمه یافته‌اند. پایان این فعالیت تأیید شود و خاتمه یابد؟', { confirmLabel: 'تأیید و خاتمه' }))) return;
    setApproving(true);
    try {
      await approveSplitTask(task.id);
      showToast('پایان فعالیت تأیید شد.', 'ok');
    } catch (err) {
      showToast(userErrorMessage(err, 'پایان فعالیت تأیید نشد.'), 'error');
    } finally {
      setApproving(false);
    }
  };
  const open = (id: string) => onOpenTask && (
    <button type="button" onClick={() => onOpenTask(id)} className="text-indigo-700 dark:text-indigo-300 font-bold hover:underline cursor-pointer">
      مشاهده
    </button>
  );

  return (
    <div className="space-y-2.5">
      {info.fromSplit && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-100 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 px-3.5 py-2.5 text-xs text-indigo-900 dark:text-indigo-200">
          <CornerUpRight className="w-4 h-4 shrink-0" />
          <span>این فعالیت بخشی از تقسیم{info.source ? <> «<b>{info.source.title}</b>»</> : ' یک فعالیت دیگر'} است.</span>
          {info.source && open(info.source.id)}
        </div>
      )}

      {info.splitAtUtc && (
        <section className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-500/10 p-3.5 space-y-3">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-amber-900 dark:text-amber-200">
              <Lock className="w-4 h-4" /> تقسیم‌شده به {toPersianDigits(info.totalParts || info.parts.length)} فعالیت
            </div>
            <span className="text-[11px] text-amber-800/80 dark:text-amber-200/70">{formatJalaliDay(info.splitAtUtc)}</span>
          </header>
          <p className="text-[11px] leading-6 text-amber-900/80 dark:text-amber-200/80">
            این فعالیت دیگر قابل تغییر نیست و در تاریخچه می‌ماند؛ کار روی بخش‌های آن ادامه پیدا می‌کند و وقتی همه‌ی بخش‌ها خاتمه یافتند، با تأیید مالک یا مسئولش خاتمه می‌یابد.
          </p>

          {awaiting && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
              <span className="font-bold">همه‌ی بخش‌ها خاتمه یافته‌اند؛ منتظر تأیید پایان فعالیت.</span>
              {canApprove
                ? <button type="button" disabled={approving} onClick={approve} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50">تأیید و خاتمه</button>
                : <span className="opacity-80">تأیید با مالک یا مسئول فعالیت است.</span>}
            </div>
          )}

          {(info.totalParts || info.parts.length) > 0 && (
            <>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 rounded-full bg-white/70 dark:bg-slate-900/50 overflow-hidden">
                  <div className="h-full bg-emerald-500 transition-all" style={{ width: `${Math.round((info.completedParts / (info.totalParts || info.parts.length)) * 100)}%` }} />
                </div>
                <span className="text-[11px] font-bold text-amber-900 dark:text-amber-200 tabular-nums">
                  {toPersianDigits(info.completedParts)} از {toPersianDigits(info.totalParts || info.parts.length)} تمام شده
                </span>
              </div>
              <ul className="space-y-1.5">
                {info.parts.map((part, index) => {
                  const cfg = STATUSES[part.status] || STATUSES.todo;
                  return (
                    <li key={part.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 px-3 py-2 text-xs">
                      <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0">{toPersianDigits(index + 1)}</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100 min-w-0 flex-1 truncate">{part.title}</span>
                      {part.responsibleName && <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400"><UserIcon className="w-3 h-3" />{part.responsibleName}</span>}
                      <span className="text-slate-400">{formatJalaliDay(part.dueDate)}</span>
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${cfg.badgeBg} ${cfg.badgeText} ${cfg.borderColor}`}>{cfg.title}</span>
                      {open(part.id)}
                    </li>
                  );
                })}
              </ul>
              {info.totalParts > info.parts.length && (
                <p className="text-[11px] text-amber-900/70 dark:text-amber-200/70">
                  {toPersianDigits(info.totalParts - info.parts.length)} بخش دیگر هم هست که به آن‌ها دسترسی ندارید.
                </p>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
};

export const SplitBadge: React.FC<{ task: Task }> = ({ task }) =>
  task.split?.splitAtUtc ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200"><Split className="w-3 h-3" />تقسیم‌شده</span>
  ) : null;
