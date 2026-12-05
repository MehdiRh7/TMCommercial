// Which commercial features this server runs (GET /api/platform/edition, after sign-in). The screens of a feature
// the server does not run are not shown: its routes answer 404 there. Until the answer is known (and when the server
// has no such route, as on the hosts without the commercial edition) no feature is on.
import { useSyncExternalStore } from 'react';
import { apiRequest, NexusApiError } from './nexusApi';

/** The names the server uses (NexusCore.Application/Editions/EditionFeatures.cs). */
export const FEATURE = {
  sso: 'Sso', mfa: 'Mfa', passwordPolicy: 'PasswordPolicy', serviceAccounts: 'ServiceAccounts', guestAccounts: 'GuestAccounts',
  ldapSync: 'LdapSync', offboarding: 'Offboarding',
  customStatuses: 'CustomStatuses', pendingStatus: 'PendingStatus', plans: 'Plans', taskReview: 'TaskReview', timesheets: 'Timesheets',
  taskTemplates: 'TaskTemplates', taskImport: 'TaskImport', taskPlanning: 'TaskPlanning', bulkActions: 'BulkActions',
  workTypes: 'WorkTypes', handoff: 'Handoff', archive: 'Archive',
  automation: 'Automation', sla: 'Sla', webhooks: 'Webhooks', membership: 'Membership', reportSubscriptions: 'ReportSubscriptions', retention: 'Retention',
  executiveDashboard: 'ExecutiveDashboard', auditTrail: 'AuditTrail', teamCapacity: 'TeamCapacity', deadlineExtensions: 'DeadlineExtensions', taskPool: 'TaskPool', performanceReport: 'PerformanceReport', escalation: 'Escalation', okr: 'Okr',
} as const;

let features: ReadonlySet<string> = new Set();
let version = 0;
const listeners = new Set<() => void>();

function set(next: Iterable<string>): void {
  features = new Set(next);
  version += 1;
  listeners.forEach((l) => l());
}

/** Asks the server which features it runs; a failed or missing answer means none. */
export async function loadEdition(): Promise<void> {
  try {
    const answer = await apiRequest<{ features?: string[] }>('GET', '/api/platform/edition', { cache: 'no-store' });
    set(answer?.features || []);
  } catch (err) {
    // A server without the edition route is not the commercial one; what every host has is the hand-over of a task.
    set(err instanceof NexusApiError && err.httpStatus === 404 ? [FEATURE.handoff] : []);
  }
}

/** Signed out: the next user may be on another server's answer. */
export function resetEdition(): void {
  set([]);
}

export function featureOn(feature: string): boolean {
  return features.has(feature);
}

export function anyFeatureOn(...names: string[]): boolean {
  return names.some((n) => features.has(n));
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => version;

/** Re-renders when the answer arrives; returns a number that changes with it (use it in dependency lists). */
export function useEdition(): number {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** One feature, reactive. */
export function useFeature(feature: string): boolean {
  useEdition();
  return featureOn(feature);
}
