import React, { useMemo } from 'react';
import {
  Play, Settings, Search, Pause, Check, Layers, History, Clock, Calendar, Users,
  ShieldCheck, ShieldAlert, BarChart3, Info, ArrowLeft,
} from 'lucide-react';
import { TaskLog, TaskStatus, STATUSES } from '../types';
import { formatToJalali, toPersianDigits, isOverdue } from '../utils/helpers';

/** Days in one stage after which a task counts as stuck there. */
const STUCK_DAYS = 3;

type Stage = TaskStatus | 'review';

const META: Record<Stage, { title: string; color: string; Icon: React.ElementType }> = {
  todo: { title: STATUSES.todo.title, color: '#64748b', Icon: Play },
  in_progress: { title: STATUSES.in_progress.title, color: '#2563eb', Icon: Settings },
  review: { title: 'بازبینی', color: '#6366f1', Icon: Search },
  completed: { title: STATUSES.completed.title, color: '#10b981', Icon: Check },
  paused: { title: STATUSES.paused.title, color: '#a855f7', Icon: Pause },
  pending: { title: STATUSES.pending.title, color: '#e11d48', Icon: Pause },
};
const STAGE_KEYS: TaskStatus[] = ['todo', 'in_progress', 'paused', 'completed'];
// «در انتظار» is a held status like «متوقف»: the flow draws it on the same branch.
const stageByTitle = (t: string): Stage | undefined => t === STATUSES.pending.title ? 'paused' : STAGE_KEYS.find((k) => STATUSES[k].title === t);

const fmtDuration = (ms: number) => {
  const m = Math.floor(ms / 60000);
  if (m < 1) return '۰ دقیقه';
  if (m < 60) return `${toPersianDigits(m)} دقیقه`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${toPersianDigits(h)} ساعت${m % 60 ? ` و ${toPersianDigits(m % 60)} دقیقه` : ''}`;
  const d = Math.floor(h / 24);
  return `${toPersianDigits(d)} روز${h % 24 ? ` و ${toPersianDigits(h % 24)} ساعت` : ''}`;
};

const PALETTE = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#ef4444'];
const colorFor = (name: string) => {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
};
const Avatar: React.FC<{ name: string; size?: number }> = ({ name, size = 22 }) => (
  <span
    className="inline-flex items-center justify-center rounded-full text-white font-bold shrink-0"
    style={{ width: size, height: size, background: colorFor(name), fontSize: size * 0.38 }}
    title={name}
  >
    {name.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('')}
  </span>
);

const isAssign = (l: TaskLog) => l.serverAction === 'Assignee changed' || l.action.includes('تغییر مسئول');
const isCreate = (l: TaskLog) => l.serverAction === 'Task created' || l.action.includes('ایجاد فعالیت');

interface Entry { stage: Stage; at: number; by: string; owner: string; why: string }

export const TaskVisualHistory: React.FC<{ logs: TaskLog[]; currentStatus?: TaskStatus; createdAt?: string; creatorName?: string; dueDate?: string }> = ({ logs: rawLogs, currentStatus: rawCurrentStatus, createdAt, creatorName, dueDate }) => {
  const currentStatus: TaskStatus | undefined = rawCurrentStatus === 'pending' ? 'paused' : rawCurrentStatus;
  // A task nobody has acted on has no log yet: show its start as the one event so the map is never empty.
  const logs = useMemo<TaskLog[]>(
    () => (rawLogs.length > 0 ? rawLogs : [{
      id: 'created', taskId: '', userId: '', userName: creatorName || 'سیستم',
      action: 'ثبت و ایجاد فعالیت جدید', serverAction: 'Task created', createdAt: createdAt || new Date().toISOString(),
    }]),
    [rawLogs, createdAt, creatorName],
  );
  const m = useMemo(() => {
    const sorted = [...logs].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const re = /از\s*"([^"]+)"\s*به\s*"([^"]+)"/;
    const entries: Entry[] = [];
    let owner = '';
    const push = (stage: Stage, l: TaskLog) => {
      if (entries.length && entries[entries.length - 1].stage === stage) return;
      entries.push({ stage, at: new Date(l.createdAt).getTime(), by: l.userName, owner: owner || l.userName, why: l.action });
    };
    sorted.forEach((l, i) => {
      if (i === 0) {
        owner = l.userName;
        entries.push({ stage: 'todo', at: new Date(l.createdAt).getTime(), by: l.userName, owner, why: l.action });
      }
      if (isAssign(l) && l.details) owner = l.details.split(/[،,]| و /)[0].trim() || owner;
      const sa = l.serverAction;
      if (sa === 'Submitted for review') push('review', l);
      else if (sa === 'Review rejected - back to work') push('in_progress', l);
      else if (sa === 'Review approved' || sa === 'Review approved - not completed' || sa === 'Completed (no review configured)') push('completed', l);
      else {
        const r = re.exec(l.details || '');
        const to = r && stageByTitle(r[2]);
        const from = r && stageByTitle(r[1]);
        if (to) {
          if (entries.length === 1 && from && entries[0].stage !== from) entries[0].stage = from;
          push(to, l);
        }
      }
    });

    const now = Date.now();
    const lastEntry = entries[entries.length - 1];
    let current: Stage = lastEntry ? lastEntry.stage : currentStatus || 'todo';
    if (currentStatus && lastEntry && lastEntry.stage !== 'review' && lastEntry.stage !== currentStatus) current = currentStatus;
    const done = current === 'completed';

    const spent: Record<Stage, number> = { todo: 0, in_progress: 0, review: 0, completed: 0, paused: 0, pending: 0 };
    const first: Partial<Record<Stage, Entry>> = {};
    const edges = new Map<string, number>();
    entries.forEach((en, i) => {
      if (!first[en.stage]) first[en.stage] = en;
      const end = i < entries.length - 1 ? entries[i + 1].at : done ? en.at : now;
      spent[en.stage] += Math.max(0, end - en.at);
      if (i > 0) { const k = `${entries[i - 1].stage}>${en.stage}`; edges.set(k, (edges.get(k) || 0) + 1); }
    });
    const visited = new Set<Stage>(entries.map((e) => e.stage));
    visited.add(current);
    const t0 = entries.length ? entries[0].at : now;
    const total = (done && lastEntry ? lastEntry.at : now) - t0;
    const sinceMs = lastEntry ? Math.max(0, now - lastEntry.at) : 0;
    const hasReview = visited.has('review');
    return { sorted, entries, spent, first, edges, visited, current, total, sinceMs, hasReview, done, owner };
  }, [logs, currentStatus]);

  if (m.sorted.length === 0) {
    return (
      <div className="p-4 text-center text-xs text-slate-400 bg-slate-50/50 dark:bg-slate-800/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
        هنوز لاگی برای نمایش مسیر فعالیت ثبت نشده است.
      </div>
    );
  }

  const overdue = !!dueDate && isOverdue(dueDate, m.current);
  const stuck = !m.done && m.sinceMs >= STUCK_DAYS * 86400000;
  const main: Stage[] = m.hasReview ? ['todo', 'in_progress', 'review', 'completed'] : ['todo', 'in_progress', 'completed'];
  const lastLog = m.sorted[m.sorted.length - 1];
  const spentTotal = Math.max(1, (Object.values(m.spent) as number[]).reduce((a, b) => a + b, 0));
  const cols = main.length * 2 - 1;
  const N = main.length;
  const PI = main.indexOf('in_progress'); // paused sits under "in progress"
  const xR = (i: number) => `((100% - ${30 * (N - 1)}px) / ${N} * ${i + 0.5} + ${30 * i}px)`;
  interface Lane { a: number; b: number; oa: number; ob: number; level: number; arrowA: boolean; arrowB: boolean; color: string; dashed: boolean; count: number }
  const cnt = (k: string) => m.edges.get(k) || 0;
  // lanes below the cards: transitions to/from "paused"
  const bottom: Lane[] = [];
  main.forEach((st, a) => {
    const down = cnt(`${st}>paused`), up = cnt(`paused>${st}`);
    if (down || up) bottom.push({ a, b: PI, oa: 0, ob: 0, level: 0, arrowA: up > 0, arrowB: down > 0, color: META.paused.color, dashed: false, count: down + up });
    else if (st === 'in_progress' && !m.visited.has('paused')) bottom.push({ a, b: PI, oa: 0, ob: 0, level: 0, arrowA: true, arrowB: true, color: '#c4b5fd', dashed: true, count: 0 });
  });
  bottom.sort((x, y) => Math.abs(x.a - PI) - Math.abs(y.a - PI));
  bottom.forEach((ln, k) => { ln.level = 18 + k * 12; ln.ob = ln.oa = (k - (bottom.length - 1) / 2) * 14; });
  const bottomH = bottom.length ? 18 + bottom.length * 12 + 14 : 0;
  // lanes above the cards: skipped stages and steps back
  const top: Lane[] = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const fwd = cnt(`${main[i]}>${main[j]}`), back = cnt(`${main[j]}>${main[i]}`);
    if (!((j - i >= 2 && (fwd || back)) || (j - i === 1 && back))) continue;
    const showF = j - i >= 2 ? fwd : 0;
    const color = showF && back ? '#64748b' : showF ? META[main[j]].color : META[main[i]].color;
    top.push({ a: i, b: j, oa: 0, ob: 0, level: 0, arrowA: back > 0, arrowB: showF > 0, color, dashed: false, count: showF + back });
  }
  top.sort((x, y) => (y.b - y.a) - (x.b - x.a));
  const used: Record<number, number> = {};
  const spread = (c: number) => { const n = used[c] || 0; used[c] = n + 1; return n === 0 ? 0 : (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 10; };
  top.forEach((ln, k) => { ln.level = 12 + k * 12; ln.oa = spread(ln.a); ln.ob = spread(ln.b); });
  const topH = top.length ? 12 + top.length * 12 + 8 : 0;

  const LaneView: React.FC<{ ln: Lane; side: 'top' | 'bottom' }> = ({ ln, side }) => {
    const line = `2.5px ${ln.dashed ? 'dashed' : 'solid'} ${ln.color}`;
    const tri = (up: boolean): React.CSSProperties => ({
      position: 'absolute', [up ? 'top' : 'bottom']: 0, right: -7, width: 0, height: 0,
      borderLeft: '6px solid transparent', borderRight: '6px solid transparent',
      [up ? 'borderBottom' : 'borderTop']: `8px solid ${ln.color}`,
    });
    const v = { position: 'absolute' as const, width: 0, borderRight: line };
    const xa = `calc(${xR(ln.a)} + ${ln.oa}px)`, xb = `calc(${xR(ln.b)} + ${ln.ob}px)`;
    const lo = ln.a < ln.b ? xa : xb, hi = ln.a < ln.b ? xb : xa;
    const same = ln.a === ln.b;
    const badge = ln.count > 1 && (
      <span
        className="absolute text-[9px] font-bold text-white rounded-full px-1.5 leading-4"
        style={{ background: ln.color, top: same ? '50%' : ln.level - 8, right: same ? `calc(${xa} - 22px)` : `calc((${lo} + ${hi}) / 2)`, transform: same ? 'translateY(-50%)' : 'translateX(50%)' }}
      >×{toPersianDigits(ln.count)}</span>
    );
    if (side === 'bottom') {
      return (
        <>
          <div style={{ ...v, top: 0, height: same ? '100%' : ln.level, right: xa }}>
            {ln.arrowA && <span style={tri(true)} />}
            {same && ln.arrowB && <span style={tri(false)} />}
          </div>
          {!same && (
            <>
              <div style={{ position: 'absolute', top: ln.level, height: 0, right: lo, width: `calc(${hi} - ${lo})`, borderTop: line }} />
              <div style={{ ...v, top: ln.level, bottom: 0, right: xb }}>{ln.arrowB && <span style={tri(false)} />}</div>
            </>
          )}
          {badge}
        </>
      );
    }
    return (
      <>
        <div style={{ ...v, top: ln.level, bottom: 0, right: xa }}>{ln.arrowA && <span style={tri(false)} />}</div>
        <div style={{ position: 'absolute', top: ln.level, height: 0, right: lo, width: `calc(${hi} - ${lo})`, borderTop: line }} />
        <div style={{ ...v, top: ln.level, bottom: 0, right: xb }}>{ln.arrowB && <span style={tri(false)} />}</div>
        {badge}
      </>
    );
  };

  const Connector: React.FC<{ taken: boolean; color: string }> = ({ taken, color }) => (
    <div className="flex items-center justify-center self-center" aria-hidden>
      <svg width="30" height="14" viewBox="0 0 30 14">
        <line x1="28" y1="7" x2="6" y2="7" stroke={taken ? color : '#cbd5e1'} strokeWidth={taken ? 3 : 2} strokeDasharray={taken ? undefined : '4 4'} strokeLinecap="round" />
        <path d="M8,2 L2,7 L8,12" fill="none" stroke={taken ? color : '#cbd5e1'} strokeWidth={taken ? 3 : 2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );

  const StageCard: React.FC<{ s: Stage }> = ({ s }) => {
    const { color, title, Icon } = META[s];
    const visited = m.visited.has(s);
    const isCur = m.current === s;
    const en = m.first[s];
        return (
      <div
        className={`relative rounded-2xl border-2 p-2.5 min-w-0 transition-shadow ${visited ? 'bg-white dark:bg-slate-800/60' : 'bg-slate-50/70 dark:bg-slate-800/20 border-dashed ' + (s === 'completed' && overdue ? 'border-red-400' : 'border-slate-200 dark:border-slate-700')} ${isCur ? 'shadow-lg' : ''}`}
        style={visited ? { borderColor: isCur ? color : '#e2e8f0', boxShadow: isCur ? `0 6px 20px ${color}33` : undefined } : undefined}
      >
        {isCur && (
          <span className="absolute -top-2.5 right-3 text-[9px] font-bold text-white px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: stuck ? '#f59e0b' : color }}>
            {m.done ? '✓ پایان مسیر' : stuck ? '⚠ در انتظار اقدام' : '● مرحله فعلی'}
          </span>
        )}
        {s === 'completed' && overdue && (
          <span className="absolute -top-2.5 right-1/2 translate-x-1/2 text-[9px] font-bold text-white px-2 py-0.5 rounded-full whitespace-nowrap bg-red-600 shadow-sm">
            ⏰ موعد گذشته · تا {(/[۰-۹]{4}\/[۰-۹]{2}\/[۰-۹]{2}/.exec(formatToJalali(dueDate!)) || [formatToJalali(dueDate!)])[0]}
          </span>
        )}
        {isCur && (
          <span className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
            <Check className="w-3 h-3" strokeWidth={3} />
          </span>
        )}
        <div className="flex items-center justify-between gap-2">
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={isCur ? { background: color, color: '#fff' } : visited ? { background: `${color}1f`, color } : { background: '#e2e8f0', color: '#94a3b8' }}
          >
            <Icon className="w-4 h-4" />
          </span>
          <span className={`text-[13px] font-extrabold truncate ${isCur ? '' : visited ? 'text-slate-600 dark:text-slate-300' : 'text-slate-400'}`} style={isCur ? { color } : undefined}>{title}</span>
        </div>
        <dl className="mt-2 space-y-1 text-[10px] leading-4 text-slate-500 dark:text-slate-400">
          <div className="flex items-start gap-1.5"><Calendar className="w-3 h-3 mt-0.5 shrink-0" />
            <dd className="font-medium break-words">{visited && en ? formatToJalali(new Date(en.at).toISOString()) : '---'}</dd></div>
          <div className="flex items-start gap-1.5"><Clock className="w-3 h-3 mt-0.5 shrink-0" />
            <dd className="font-medium">مدت: {visited ? fmtDuration(m.spent[s]) : '---'}</dd></div>
          <div className="flex items-center gap-1.5"><Users className="w-3 h-3 shrink-0" />
            <dd className="font-medium flex items-center gap-1 min-w-0">
              {visited && en ? (<><Avatar name={isCur ? m.owner || en.owner : en.owner} size={16} /><span className="truncate">{isCur ? m.owner || en.owner : en.owner}</span></>) : '---'}
            </dd></div>
        </dl>
      </div>
    );
  };

  const summary = [
    { label: 'مدت کل', value: fmtDuration(m.total), Icon: Clock, color: '#64748b' },
    { label: 'مرحله فعلی', value: META[m.current].title, Icon: Layers, color: META[m.current].color, pill: true },
    { label: 'آخرین تغییر', value: formatToJalali(lastLog.createdAt), sub: lastLog.action, Icon: History, color: '#8b5cf6' },
    {
      label: 'وضعیت زمانی',
      value: m.done ? 'تمام شده' : stuck ? `${fmtDuration(m.sinceMs)} در یک مرحله` : 'در محدوده',
      Icon: stuck ? ShieldAlert : ShieldCheck,
      color: stuck ? '#f59e0b' : '#10b981',
      pill: true,
    },
  ];

  const recent = [...m.sorted].reverse();
  const kindColor = (l: TaskLog) => {
    const t = l.details ? re2(l.details) : undefined;
    return t ? META[t].color : isCreate(l) ? '#64748b' : isAssign(l) ? '#8b5cf6' : '#94a3b8';
  };

  return (
    <div className="space-y-4">
      {/* Legend: right above the map it explains */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-slate-200 dark:border-slate-700/60 px-3 py-2 text-[10px] text-slate-500 dark:text-slate-400 font-medium">
        <span className="flex items-center gap-1 font-bold text-slate-600 dark:text-slate-300"><Info className="w-3.5 h-3.5" />راهنما:</span>
        <span className="flex items-center gap-1"><span className="w-3.5 h-3.5 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check className="w-2.5 h-2.5" strokeWidth={3} /></span>مرحله فعلی</span>
        <span className="flex items-center gap-1"><span className="w-6 h-0.5 rounded bg-blue-500" />انتقال انجام‌شده</span>
        <span className="flex items-center gap-1"><span className="px-1 rounded-full bg-purple-500 text-white text-[8px] leading-3">×۲</span>تعداد دفعات انتقال</span>
        <span className="flex items-center gap-1"><span className="w-6 border-t-2 border-dashed border-slate-300" />مسیر طی‌نشده</span>
        <span className="flex items-center gap-1"><span className="w-3.5 h-3.5 rounded-md border-2 border-dashed border-slate-300" />مرحله‌ای که هنوز به آن نرسیده</span>
        <span className="flex items-center gap-1"><span className="w-3.5 h-3.5 rounded-md border-2 border-dashed border-red-400" />موعد گذشته</span>
      </div>

      {/* Stage map */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700/60 bg-slate-50/60 dark:bg-slate-800/20 p-3 sm:p-4 pt-5 overflow-x-auto">
        <div className="min-w-[520px]">
          <div className="grid items-stretch" style={{ gridTemplateColumns: Array.from({ length: cols }, (_, i) => (i % 2 ? '30px' : 'minmax(0,1fr)')).join(' ') }}>
            {top.length > 0 && (
              <div style={{ gridColumn: '1 / -1', gridRow: 1, height: topH }} className="relative" aria-hidden>
                {top.map((ln, i) => <LaneView key={i} ln={ln} side="top" />)}
              </div>
            )}
            {main.map((s, i) => (
              <React.Fragment key={s}>
                <div style={{ gridColumn: i * 2 + 1, gridRow: 2 }} className="min-w-0"><StageCard s={s} /></div>
                {i < main.length - 1 && (
                  <div style={{ gridColumn: i * 2 + 2, gridRow: 2 }} className="flex">
                    <Connector taken={cnt(`${s}>${main[i + 1]}`) > 0} color={META[main[i + 1]].color} />
                  </div>
                )}
              </React.Fragment>
            ))}
            {/* paused branch */}
            {bottom.length > 0 && (
              <div style={{ gridColumn: '1 / -1', gridRow: 3, height: bottomH }} className="relative" aria-hidden>
                {bottom.map((ln, i) => <LaneView key={i} ln={ln} side="bottom" />)}
              </div>
            )}
            <div style={{ gridColumn: PI * 2 + 1, gridRow: 4 }} className={bottom.length ? '' : 'mt-3'}><StageCard s="paused" /></div>
          </div>
          {/* ordered path */}
          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700/60 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 ml-1">ترتیب مراحل:</span>
            {m.entries.map((en, i) => (
              <React.Fragment key={i}>
                {i > 0 && <ArrowLeft className="w-3 h-3 text-slate-300" />}
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: `${META[en.stage].color}1a`, color: META[en.stage].color }}>
                  {toPersianDigits(i + 1)}. {META[en.stage].title}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {summary.map((c) => (
          <div key={c.label} className="rounded-2xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-slate-800/40 p-3 flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${c.color}1f`, color: c.color }}>
              <c.Icon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">{c.label}</div>
              {c.pill ? (
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-lg text-[11px] font-bold" style={{ background: `${c.color}1f`, color: c.color }}>{c.value}</span>
              ) : (
                <div className="text-[12px] font-extrabold text-slate-900 dark:text-slate-100 leading-5">{c.value}</div>
              )}
              {c.sub && <div className="text-[10px] text-slate-400 truncate">{c.sub}</div>}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {/* Recent changes */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-slate-800/40 p-4">
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-1.5"><History className="w-4 h-4 text-indigo-500" />تاریخچه تغییرات</h3>
          <ul className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {recent.map((l) => (
              <li key={l.id} className="flex items-start gap-2.5">
                <span className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white" style={{ background: kindColor(l) }}>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-bold text-slate-800 dark:text-slate-100 leading-5">{l.action}</div>
                  {l.details && <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{l.details}</div>}
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                    <Avatar name={l.userName} size={14} /><span>{l.userName}</span><span>·</span><span>{formatToJalali(l.createdAt)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Time per stage */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-slate-800/40 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5"><BarChart3 className="w-4 h-4 text-indigo-500" />زمان سپری‌شده در مراحل</h3>
            <span className="text-[10px] font-bold bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-lg">مجموع: {fmtDuration(spentTotal === 1 ? 0 : spentTotal)}</span>
          </div>
          <ul className="space-y-3">
            {([...main.slice(0, -1), 'paused', 'completed'] as Stage[]).filter((s, i, a) => a.indexOf(s) === i).map((s) => {
              const pct = Math.round((m.spent[s] / spentTotal) * 100);
              const { Icon, color, title } = META[s];
              return (
                <li key={s}>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200"><Icon className="w-3.5 h-3.5" style={{ color }} />{title}</span>
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{fmtDuration(m.spent[s])} · {toPersianDigits(pct)}٪</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700/50 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
};

/** Stage a status-change detail points to, for colouring the history list. */
function re2(details: string): Stage | undefined {
  const r = /به\s*"([^"]+)"/.exec(details);
  return r ? stageByTitle(r[1]) : undefined;
}
