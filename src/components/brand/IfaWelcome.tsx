import React from 'react';
import { AlertTriangle, ArrowLeft, Calendar, CheckCircle2, FolderKanban, ListTodo, X } from 'lucide-react';
import type { Task, User } from '../../types';
import { isOverdue, toPersianDigits } from '../../utils/helpers';
import { getCurrentJalali, PERSIAN_MONTH_NAMES } from '../../utils/jalali';
import { AnimatedCounter } from '../UserWelcomeModal';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  tasks: Task[];
  isLoading?: boolean;
  onNavigateToTab?: (tab: 'kanban' | 'calendar' | 'overdue' | 'chat' | 'notes') => void;
  onOpenTaskFilter?: (filter: 'completed' | 'projects') => void;
}

/** A ring that fills to the completion rate. */
const Ring: React.FC<{ percent: number }> = ({ percent }) => {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 128 128" className="w-36 h-36 -rotate-90" aria-hidden="true">
      <circle cx="64" cy="64" r={r} fill="none" strokeWidth="12" className="stroke-slate-200 dark:stroke-slate-700" />
      <circle
        cx="64" cy="64" r={r} fill="none" strokeWidth="12" strokeLinecap="round"
        stroke="var(--ifa-yellow)" strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)}
        style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.2,0.7,0.2,1)' }}
      />
    </svg>
  );
};

/**
 * The commercial look's welcome dashboard: today first (what to do now), the whole picture beside it as a ring,
 * what is late as one clear strip, and the three totals as quiet tiles. Same data and same actions as the
 * original one (UserWelcomeModal), laid out differently.
 */
export const IfaWelcome: React.FC<Props> = ({ isOpen, onClose, currentUser, tasks, isLoading = false, onNavigateToTab, onOpenTaskFilter }) => {
  if (!isOpen || !currentUser || isLoading) return null;

  const nowISO = new Date().toISOString().slice(0, 10);
  const j = getCurrentJalali();
  const shamsiToday = `${toPersianDigits(j.jd)} ${PERSIAN_MONTH_NAMES[j.jm - 1]} ${toPersianDigits(j.jy)}`;

  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  const overdue = tasks.filter((t) => {
    if (t.projectSubTasks && t.projectSubTasks.length > 0) {
      return t.projectSubTasks.some((st) => isOverdue(st.endDate || st.startDate || t.dueDate, st.completed ? 'completed' : t.status));
    }
    return isOverdue(t.dueDate, t.status);
  }).length;
  const today = tasks.filter((t) => t.status !== 'completed' && t.dueDate === nowISO).length;
  const projects = tasks.filter((t) => t.isProject || (t.projectSubTasks && t.projectSubTasks.length > 0)).length;
  const inProgress = tasks.filter((t) => t.status === 'in_progress' || t.status === 'review').length;
  const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
  const name = currentUser.name || currentUser.username || 'کاربر گرامی';

  const tile = 'text-right p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-[var(--ifa-yellow)] hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto dir-rtl">
      <div className="relative w-full max-w-3xl my-4 rounded-3xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="h-1.5 w-full" style={{ background: 'var(--ifa-yellow)' }} />

        {/* Header */}
        <div className="flex items-center gap-4 p-6 pb-4">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-black shrink-0" style={{ background: 'var(--ifa-yellow)', color: 'var(--ifa-charcoal)' }}>
            {name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl sm:text-2xl font-black tracking-tight truncate">سلام {name} عزیز</h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Calendar className="w-3.5 h-3.5" /> امروز {shamsiToday}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="بستن" title="بستن" className="self-start p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pb-6 space-y-4">
          {/* Today and the whole picture */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
            <div className="sm:col-span-3 rounded-2xl p-5 flex flex-col justify-between min-h-44" style={{ background: 'var(--ifa-charcoal)', color: '#fff' }}>
              <span className="text-xs font-bold text-white/70">کارهای امروز</span>
              {today > 0 ? (
                <div className="flex items-end gap-2">
                  <span className="text-6xl font-black leading-none" style={{ color: 'var(--ifa-yellow)' }}><AnimatedCounter value={today} /></span>
                  <span className="pb-1 text-sm font-bold text-white/80">فعالیت با موعد امروز</span>
                </div>
              ) : (
                <p className="text-lg sm:text-xl font-black leading-snug" style={{ color: 'var(--ifa-yellow)' }}>
                  امروز فعالیتی با موعد سررسید ندارید.
                </p>
              )}
              <div className="flex items-center gap-4 text-xs text-white/70">
                <span>در حال انجام: <b className="text-white"><AnimatedCounter value={inProgress} /></b></span>
                <span>کل فعالیت‌ها: <b className="text-white"><AnimatedCounter value={total} /></b></span>
              </div>
            </div>
            <div className="sm:col-span-2 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center gap-1">
              <div className="relative">
                <Ring percent={rate} />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-black"><AnimatedCounter value={rate} suffix="٪" /></span>
                </div>
              </div>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">پیشرفت کلی کارها</span>
            </div>
          </div>

          {/* What is late */}
          {overdue > 0 ? (
            <button
              type="button"
              onClick={() => { onClose(); onNavigateToTab?.('overdue'); }}
              className="w-full flex items-center gap-3 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-right cursor-pointer hover:bg-rose-100/70 dark:hover:bg-rose-950/60 transition-colors"
            >
              <span className="p-2 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 shrink-0"><AlertTriangle className="w-5 h-5" /></span>
              <span className="flex-1 text-sm font-bold text-rose-800 dark:text-rose-200">
                {toPersianDigits(overdue)} فعالیت از موعد گذشته است؛ بهتر است اول به آن‌ها برسید.
              </span>
              <ArrowLeft className="w-4 h-4 text-rose-500 shrink-0" />
            </button>
          ) : (
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
              <span className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-300 shrink-0"><CheckCircle2 className="w-5 h-5" /></span>
              <span className="text-sm font-bold text-emerald-800 dark:text-emerald-200">فعالیتی از موعد نگذشته است؛ همه‌چیز به‌روز است.</span>
            </div>
          )}

          {/* The totals */}
          <div className="grid grid-cols-3 gap-3">
            <div className={tile.replace('cursor-pointer', 'cursor-default')}>
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400"><span className="text-[11px] font-bold">کل فعالیت‌ها</span><ListTodo className="w-4 h-4" /></div>
              <div className="mt-2 text-2xl font-black"><AnimatedCounter value={total} /></div>
            </div>
            <button type="button" onClick={() => onOpenTaskFilter?.('completed')} className={tile}>
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400"><span className="text-[11px] font-bold">خاتمه یافته</span><CheckCircle2 className="w-4 h-4" /></div>
              <div className="mt-2 text-2xl font-black"><AnimatedCounter value={completed} /></div>
            </button>
            <button type="button" onClick={() => onOpenTaskFilter?.('projects')} className={tile}>
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400"><span className="text-[11px] font-bold">پروژه‌ها</span><FolderKanban className="w-4 h-4" /></div>
              <div className="mt-2 text-2xl font-black"><AnimatedCounter value={projects} /></div>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
          <span className="text-xs text-slate-400 hidden sm:inline">ایفا · مدیریت وظایف</span>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-2xl text-sm font-bold cursor-pointer transition-transform active:scale-[0.98]"
            style={{ background: 'var(--ifa-yellow)', color: 'var(--ifa-charcoal)' }}
          >
            ورود به برنامه
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
