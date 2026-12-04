// Objectives and key results (OKR) of the commercial edition (NexusCore Nexus.Integrations.CommercialWork, /api/okr).
// The routes exist only where the server runs Okr (see editionApi).
import { apiRequest } from './nexusApi';

const BASE = '/api/okr';

export interface KeyResult {
  id: string; objectiveId: string; title: string; kind: 'Metric' | 'Tasks';
  startValue: number; targetValue: number; currentValue: number; unit: string | null;
  progress: number | null; linkedTasks: number; doneTasks: number; taskIds: string[];
}
export interface Objective {
  id: string; title: string; description: string | null; ownerUserId: string; ownerName: string | null;
  startDate: string; endDate: string; status: 'Active' | 'Closed';
  progress: number | null; expectedProgress: number; canEdit: boolean; keyResults: KeyResult[];
}
export interface CheckIn { id: string; value: number; note: string | null; userId: string; userName: string | null; atUtc: string }

export const listObjectives = (status: 'active' | 'closed', mine: boolean) =>
  apiRequest<Objective[]>('GET', `${BASE}/objectives`, { cache: 'no-store', query: { status, mine } });
export const saveObjective = (id: string | null, body: { title: string; description?: string; startDate: string; endDate: string }) =>
  id ? apiRequest<Objective>('PUT', `${BASE}/objectives/${id}`, { body }) : apiRequest<Objective>('POST', `${BASE}/objectives`, { body });
export const closeObjective = (id: string, closed: boolean) =>
  apiRequest<Objective>('POST', `${BASE}/objectives/${id}/${closed ? 'close' : 'reopen'}`, { body: {} });
export const deleteObjective = (id: string) => apiRequest<void>('DELETE', `${BASE}/objectives/${id}`);
export const addKeyResult = (objectiveId: string, body: { title: string; kind: 'Metric' | 'Tasks'; startValue: number; targetValue: number; unit?: string }) =>
  apiRequest<Objective>('POST', `${BASE}/objectives/${objectiveId}/key-results`, { body });
export const deleteKeyResult = (id: string) => apiRequest<Objective>('DELETE', `${BASE}/key-results/${id}`);
export const checkIn = (id: string, value: number, note?: string) =>
  apiRequest<Objective>('POST', `${BASE}/key-results/${id}/check-in`, { body: { value, note: note || null } });
export const listCheckIns = (id: string) => apiRequest<CheckIn[]>('GET', `${BASE}/key-results/${id}/check-ins`, { cache: 'no-store' });
export const linkTasks = (id: string, taskIds: string[]) => apiRequest<Objective>('PUT', `${BASE}/key-results/${id}/tasks`, { body: { taskIds } });
