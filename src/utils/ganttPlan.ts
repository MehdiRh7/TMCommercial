// The scheduling behind the Gantt view (pure, so it can be tested): each task's own span, the earliest schedule that
// respects "cannot finish before the tasks it waits for", a what-if delay, and the critical path.
import type { Task } from '../types';

export const DAY_MS = 86_400_000;
export const dayNumber = (iso: string) => Math.floor(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / DAY_MS);

export interface Bar { id: string; task: Task; start: number; end: number; done: boolean }

/** The task's own span: from its start (project start, else creation) to its due date (or the day it was finished). */
export function barOf(task: Task): Bar {
  const done = task.status === 'completed';
  const end = dayNumber(done && task.actualCompletionDate ? task.actualCompletionDate : task.dueDate);
  const start = Math.min(dayNumber(task.projectCharter?.startDate || task.createdAt), end - 1);
  return { id: task.id, task, start, end: Math.max(end, start + 1), done };
}

/**
 * Earliest schedule: a task cannot finish before the tasks it waits for, so it moves to start when the last of them ends
 * (its own length kept). One task can be given extra days to see what a delay does to the rest. The critical path is
 * the chain that decides the last end date.
 */
export function plan(bars: Map<string, Bar>, waitsFor: Map<string, string[]>, delayId: string | null, delayDays: number) {
  const out = new Map<string, { start: number; end: number }>();
  const visiting = new Set<string>();
  const solve = (id: string): { start: number; end: number } => {
    const known = out.get(id);
    if (known) return known;
    const bar = bars.get(id)!;
    // A cycle (should not exist) is cut here instead of looping forever.
    if (visiting.has(id)) return { start: bar.start, end: bar.end };
    visiting.add(id);
    const length = bar.end - bar.start + (id === delayId ? delayDays : 0);
    const free = bar.done ? bar.start : Math.max(bar.start, ...(waitsFor.get(id) || []).filter((d) => bars.has(d)).map((d) => solve(d).end));
    const result = bar.done ? { start: bar.start, end: bar.end } : { start: free, end: free + length };
    visiting.delete(id);
    out.set(id, result);
    return result;
  };
  bars.forEach((_, id) => solve(id));
  const open = [...out.entries()].filter(([id]) => !bars.get(id)!.done);
  const critical = new Set<string>();
  if (open.length) {
    let cur = open.sort((a, b) => b[1].end - a[1].end)[0][0];
    critical.add(cur);
    for (;;) {
      const next = (waitsFor.get(cur) || []).find((d) => out.get(d) && !bars.get(d)!.done && out.get(d)!.end === out.get(cur)!.start);
      if (!next || critical.has(next)) break;
      critical.add(next);
      cur = next;
    }
  }
  return { out, critical, end: open.length ? Math.max(...open.map(([, v]) => v.end)) : 0 };
}

