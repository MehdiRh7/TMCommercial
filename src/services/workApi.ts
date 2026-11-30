/**
 * Track 2 (زمان، درخواست و اتوماسیون): time logged on a task and its estimate, workload,
 * message to task, meeting minutes to tasks, automation rules and SLA, scheduled report digests.
 *
 * Backend: /api/task-management (timesheets, automation, report-subscriptions, tasks/{id}/time)
 * and /api/calendar/meetings/{id}/actions (Nexus.Integrations.CalendarTasks).
 * Use apiRequest; do not add these calls to nexusApi.ts. See docs/UI-WORKSTREAMS.md.
 */
import { apiRequest, reloadTasksSoon } from './nexusApi';
import type { Meeting } from './meetingApi';
import type {
  AutomationLogEntry,
  AutomationRule,
  ConvertMeetingActionsResult,
  ReportSubscription,
  SaveAutomationRule,
  SaveReportSubscription,
  TaskTime,
  TimeEntry,
  Workload,
} from '../components/work/types';

export const TASK_MANAGEMENT_BASE = '/api/task-management';
export const MEETINGS_BASE = '/api/calendar/meetings';
const TM = TASK_MANAGEMENT_BASE;

/** Permissions (Nexus.TaskManagement/Permissions/TaskManagementPermissions.cs). */
export const WORK_PERMISSIONS = {
  tasksView: 'Tasks.View',
  tasksCreate: 'Tasks.Create',
  tasksEdit: 'Tasks.Edit',
  logTime: 'Timesheets.Log',
  viewAllTime: 'Timesheets.ViewAll',
  manageAutomation: 'Automation.Manage',
  meetingsEdit: 'Meetings.Edit',
} as const;

/** Today in Iran as yyyy-MM-dd (the server's days are Iranian days). */
export function todayIso(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tehran' });
}
/** The day `days` after the given yyyy-MM-dd. */
export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// ------------------------------------------------------------------ timesheets

export const logTime = (input: { taskId: string; date: string; minutes: number; note?: string | null }) =>
  apiRequest<TimeEntry>('POST', `${TM}/timesheets/entries`, { body: { ...input, note: input.note?.trim() || null } });

export const getWorkload = (from: string, to: string, capacityMinutes?: number) =>
  apiRequest<Workload>('GET', `${TM}/timesheets/workload`, { query: { from, to, capacityMinutes }, cache: 'no-store' });

export const getTaskTime = (taskId: string) => apiRequest<TaskTime>('GET', `${TM}/tasks/${taskId}/time`, { cache: 'no-store' });
export const setTaskEstimate = (taskId: string, minutes: number | null) =>
  apiRequest<TaskTime>('PUT', `${TM}/tasks/${taskId}/estimate`, { body: { minutes } });

/** Tasks to log time on: a title search over the tasks the caller may see. */
export const searchTasks = (search: string) =>
  apiRequest<{ items: { id: string; title: string }[] }>('GET', `${TM}/tasks`, { query: { search: search.trim() || undefined, pageNumber: 1, pageSize: 10 } });

// ------------------------------------------------------------------ message to task

/** One click: a chat message becomes a task; the message is kept as the task's source. */
export const taskFromMessage = (messageId: string, text: string, title?: string) =>
  apiRequest<{ id: string; title: string }>('POST', `${TM}/tasks/from-message`, { body: { messageId, text, title: title?.trim() || null } });

// ------------------------------------------------------------------ meeting actions

export async function convertMeetingAction(meetingId: string, index: number) {
  const result = await apiRequest<ConvertMeetingActionsResult<Meeting>>('POST', `${MEETINGS_BASE}/${meetingId}/actions/${index}/convert-to-task`);
  reloadTasksSoon();
  return result;
}
export async function convertAllMeetingActions(meetingId: string) {
  const result = await apiRequest<ConvertMeetingActionsResult<Meeting>>('POST', `${MEETINGS_BASE}/${meetingId}/actions/convert-all`);
  reloadTasksSoon();
  return result;
}

// ------------------------------------------------------------------ automation

export const listAutomationRules = () => apiRequest<AutomationRule[]>('GET', `${TM}/automation/rules`, { cache: 'no-store' });
export const createAutomationRule = (input: SaveAutomationRule) => apiRequest<AutomationRule>('POST', `${TM}/automation/rules`, { body: input });
export const updateAutomationRule = (id: string, input: SaveAutomationRule) =>
  apiRequest<AutomationRule>('PUT', `${TM}/automation/rules/${id}`, { body: input });
export const deleteAutomationRule = (id: string) => apiRequest<void>('DELETE', `${TM}/automation/rules/${id}`);
export const listAutomationLog = (taskId?: string) =>
  apiRequest<AutomationLogEntry[]>('GET', `${TM}/automation/log`, { query: { taskId }, cache: 'no-store' });

// ------------------------------------------------------------------ report digests (the caller's own)

export const listReportSubscriptions = () => apiRequest<ReportSubscription[]>('GET', `${TM}/report-subscriptions`, { cache: 'no-store' });
export const createReportSubscription = (input: SaveReportSubscription) =>
  apiRequest<ReportSubscription>('POST', `${TM}/report-subscriptions`, { body: input });
export const updateReportSubscription = (id: string, input: SaveReportSubscription) =>
  apiRequest<ReportSubscription>('PUT', `${TM}/report-subscriptions/${id}`, { body: input });
export const deleteReportSubscription = (id: string) => apiRequest<void>('DELETE', `${TM}/report-subscriptions/${id}`);

// ------------------------------------------------------------------ lookups for the rule editor

/** The organization's work types (for «بر اساس نوع فعالیت» conditions). */
export const listWorkTypes = () =>
  apiRequest<{ id: string; name: string; isActive: boolean }[]>('GET', `${TM}/work-types`, { cache: 'no-store' }).catch(() => []);
