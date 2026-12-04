// The task pool of the commercial edition (NexusCore Nexus.Integrations.CommercialWork, /api/task-pool).
// The routes exist only where the server runs TaskPool (see editionApi).
import { apiRequest } from './nexusApi';

const BASE = '/api/task-pool';

export interface PoolTask {
  taskId: string;
  title: string;
  description: string | null;
  dueDate: string;
  priority: 'Low' | 'Medium' | 'High';
  estimatedMinutes: number | null;
  postedByUserId: string;
  postedByName: string | null;
  postedAtUtc: string;
  claimedByUserId: string | null;
  claimedByName: string | null;
  claimedAtUtc: string | null;
  claimerStillResponsible?: boolean;
}

export interface ClaimResult { task: PoolTask; overCapacity: boolean; freeMinutesBefore: number }

export type PoolScope = 'open' | 'posted' | 'claimed';

export const listPool = (scope: PoolScope) => apiRequest<PoolTask[]>('GET', BASE, { cache: 'no-store', query: { scope } });
export const createPoolTask = (body: { title: string; description?: string; dueDate: string; priority: 'Low' | 'Medium' | 'High'; estimatedMinutes?: number }) =>
  apiRequest<PoolTask>('POST', `${BASE}/new`, { body });
export const postToPool = (taskId: string) => apiRequest<PoolTask>('POST', BASE, { body: { taskId } });
export const claimPoolTask = (taskId: string) => apiRequest<ClaimResult>('POST', `${BASE}/${taskId}/claim`, { body: {} });
export const releasePoolTask = (taskId: string) => apiRequest<PoolTask>('POST', `${BASE}/${taskId}/release`, { body: {} });
export const withdrawFromPool = (taskId: string) => apiRequest<void>('DELETE', `${BASE}/${taskId}`);
