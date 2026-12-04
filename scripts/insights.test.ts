import assert from 'node:assert/strict';
import { test } from 'node:test';
import { barOf, plan, type Bar } from '../src/utils/ganttPlan';
import type { Task } from '../src/types';

const day = (iso: string) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
const bar = (id: string, from: string, to: string, done = false): Bar => ({ id, task: { id } as Task, start: day(from), end: day(to), done });

// a (1-10) -> b (10-15) -> d (15-20); c (1-5) -> d. d waits for b and c.
const bars = () => new Map<string, Bar>([
  ['a', bar('a', '2031-01-01', '2031-01-10')],
  ['b', bar('b', '2031-01-10', '2031-01-15')],
  ['c', bar('c', '2031-01-01', '2031-01-05')],
  ['d', bar('d', '2031-01-15', '2031-01-20')],
]);
const waits = new Map<string, string[]>([['b', ['a']], ['d', ['b', 'c']]]);

test('without a delay the schedule is the tasks as planned, and the critical path is the longest chain', () => {
  const r = plan(bars(), waits, null, 0);
  assert.equal(r.end, day('2031-01-20'));
  assert.deepEqual([...r.critical].sort(), ['a', 'b', 'd']);
  assert.equal(r.out.get('d')!.start, day('2031-01-15'));
});

test('a delay on a task moves what waits for it, and the end of the chain', () => {
  const r = plan(bars(), waits, 'a', 3);
  assert.equal(r.out.get('a')!.end, day('2031-01-13'));
  assert.equal(r.out.get('b')!.start, day('2031-01-13'));
  assert.equal(r.out.get('d')!.end, day('2031-01-23'));
  assert.equal(r.end - plan(bars(), waits, null, 0).end, 3);
});

test('a delay off the critical path (with slack) does not move the end', () => {
  const r = plan(bars(), waits, 'c', 5);
  assert.equal(r.out.get('c')!.end, day('2031-01-10'));
  assert.equal(r.end, day('2031-01-20'));
});

test('a finished task keeps its dates and is never on the critical path', () => {
  const b = bars();
  b.set('a', bar('a', '2031-01-01', '2031-01-10', true));
  const r = plan(b, waits, 'a', 9);
  assert.equal(r.out.get('a')!.end, day('2031-01-10'));
  assert.ok(!r.critical.has('a'));
});

test('a dependency cycle cannot hang the schedule', () => {
  const b = new Map<string, Bar>([['x', bar('x', '2031-02-01', '2031-02-05')], ['y', bar('y', '2031-02-05', '2031-02-09')]]);
  const r = plan(b, new Map([['x', ['y']], ['y', ['x']]]), null, 0);
  assert.equal(r.out.size, 2);
});

test('a task spans from its project start (else creation) to its due date, at least one day', () => {
  const t = { id: 't', status: 'in_progress', dueDate: '2031-03-10', createdAt: '2031-03-01T08:00:00Z', projectCharter: undefined } as unknown as Task;
  const b = barOf(t);
  assert.equal(b.start, day('2031-03-01'));
  assert.equal(b.end, day('2031-03-10'));
  const created = barOf({ ...t, createdAt: '2031-04-01T00:00:00Z' } as Task);
  assert.equal(created.end - created.start, 1);
  const finished = barOf({ ...t, status: 'completed', actualCompletionDate: '2031-03-05T10:00:00Z' } as Task);
  assert.equal(finished.end, day('2031-03-05'));
  assert.equal(finished.done, true);
});

import { canOpenTab } from '../src/utils/permissions';

const userWith = (...permissions: string[]) => ({ id: 'u', permissions } as never);

test('management views need their own permission, not only Tasks.View', () => {
  for (const [tab, permission] of [['dashboard', 'Insights.ViewDashboard'], ['capacity', 'TeamCapacity.View'], ['performance', 'TeamPerformance.View'], ['attention', 'TeamAttention.View']] as const) {
    assert.equal(canOpenTab(userWith('Tasks.View'), tab), false, `${tab} without its permission`);
    assert.equal(canOpenTab(userWith(permission), tab), false, `${tab} without Tasks.View`);
    assert.equal(canOpenTab(userWith('Tasks.View', permission), tab), true, `${tab} with both`);
    // While the permissions are unknown the menu stays closed (fail closed).
    assert.equal(canOpenTab({ id: 'u' } as never, tab), false, `${tab} with unknown permissions`);
  }
});

test('the shared views stay open to anyone with Tasks.View', () => {
  for (const tab of ['gantt', 'okr', 'pool', 'extensions'] as const) {
    assert.equal(canOpenTab(userWith('Tasks.View'), tab), true, tab);
    assert.equal(canOpenTab(userWith('Notes.Manage'), tab), false, tab);
  }
});
