// Deadline-extension requests of the commercial edition (NexusCore Nexus.Integrations.CommercialWork,
// /api/deadline-extensions). The routes exist only where the server runs DeadlineExtensions (see editionApi).
import { apiRequest } from './nexusApi';

const BASE = '/api/deadline-extensions';

export type ExtensionStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface ExtensionRequest {
  id: string;
  taskId: string;
  taskTitle: string;
  requestedByUserId: string;
  requestedByName: string | null;
  decisionMakerUserId: string | null;
  decisionMakerName: string | null;
  currentDueDate: string;
  requestedDueDate: string;
  reason: string;
  status: ExtensionStatus;
  approvedDueDate: string | null;
  decisionNote: string | null;
  createdAtUtc: string;
  decidedAtUtc: string | null;
}

export const listExtensions = (scope: 'mine' | 'decide', pendingOnly = false) =>
  apiRequest<ExtensionRequest[]>('GET', BASE, { cache: 'no-store', query: { scope, pendingOnly } });

export const listTaskExtensions = (taskId: string) =>
  apiRequest<ExtensionRequest[]>('GET', `${BASE}/by-task/${taskId}`, { cache: 'no-store' });

export const requestExtension = (taskId: string, requestedDueDate: string, reason: string) =>
  apiRequest<ExtensionRequest>('POST', BASE, { body: { taskId, requestedDueDate, reason } });

export const approveExtension = (id: string, approvedDueDate?: string, note?: string) =>
  apiRequest<ExtensionRequest>('POST', `${BASE}/${id}/approve`, { body: { approvedDueDate: approvedDueDate || null, note: note || null } });

export const rejectExtension = (id: string, note: string) =>
  apiRequest<ExtensionRequest>('POST', `${BASE}/${id}/reject`, { body: { note } });

export const cancelExtension = (id: string) =>
  apiRequest<ExtensionRequest>('POST', `${BASE}/${id}/cancel`, { body: {} });
