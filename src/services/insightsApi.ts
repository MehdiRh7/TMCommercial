// Manager insights of the commercial edition (NexusCore Nexus.TaskManagement, /api/task-management/insights/*):
// the executive dashboard, the dependency graph behind the Gantt view and the audit trail of task changes.
// Each route exists only where the server runs its feature (see editionApi); elsewhere it answers 404.
import { apiRequest } from './nexusApi';

const BASE = '/api/task-management/insights';

export interface InsightsTrendPoint { weekStart: string; completed: number; onTime: number }
export interface InsightsPersonLoad { userId: string; name: string; open: number; overdue: number }

/** The organization at a glance, over the tasks the caller may see (the server decides which). */
export interface InsightsOverview {
  today: string;
  open: number;
  overdue: number;
  inReview: number;
  completed90Days: number;
  onTime90Days: number;
  slaTracked: number;
  slaBreached30Days: number;
  trend: InsightsTrendPoint[];
  mostOverdue: InsightsPersonLoad[];
}

export interface DependencyEdge { taskId: string; blockedByTaskId: string }

export interface AuditFeedEntry {
  id: string;
  occurredAtUtc: string;
  userId: string | null;
  userName: string | null;
  action: string;
  entityName: string | null;
  entityId: string | null;
  taskTitle: string | null;
  details: string | null;
  ipAddress: string | null;
}

export interface AuditFeedPage { items: AuditFeedEntry[]; pageNumber: number; pageSize: number; totalCount: number; totalPages: number }

export interface AuditFeedFilters {
  page: number;
  pageSize: number;
  search?: string;
  userId?: string;
  /** false: only task changes (the default); true: every kind of event of the organization. */
  allEvents?: boolean;
  newestFirst?: boolean;
}

export const getInsightsOverview = () =>
  apiRequest<InsightsOverview>('GET', `${BASE}/overview`, { cache: 'no-store' });

export async function getDependencyEdges(): Promise<DependencyEdge[]> {
  const graph = await apiRequest<{ edges?: DependencyEdge[] }>('GET', `${BASE}/dependency-graph`, { cache: 'no-store' });
  return graph?.edges || [];
}

export const listAuditFeed = (f: AuditFeedFilters) =>
  apiRequest<AuditFeedPage>('GET', `${BASE}/changes`, {
    cache: 'no-store',
    query: {
      pageNumber: f.page,
      pageSize: f.pageSize,
      search: f.search?.trim() || undefined,
      userId: f.userId || undefined,
      entity: f.allEvents ? 'all' : undefined,
      sort: f.newestFirst === false ? 'asc' : 'desc',
    },
  });

// Team capacity (NexusCore Nexus.Integrations.TeamCapacity, GET /api/team-capacity; feature TeamCapacity).
export interface TeamCapacityRow {
  userId: string;
  name: string;
  positionTitle: string | null;
  depth: number;
  openTasks: number;
  overdueTasks: number;
  unestimatedTasks: number;
  remainingMinutes: number;
  capacityMinutes: number;
  freeMinutes: number;
  utilization: number | null;
}
export interface TeamCapacity { weeks: number; weeklyCapacityMinutes: number; people: TeamCapacityRow[] }

export const getTeamCapacity = (opts: { includeIndirect: boolean; weeks: number }) =>
  apiRequest<TeamCapacity>('GET', '/api/team-capacity', {
    cache: 'no-store',
    query: { includeIndirect: opts.includeIndirect, weeks: opts.weeks },
  });

// Team performance and the attention list (NexusCore Nexus.Integrations.TeamPerformance; features PerformanceReport, Escalation).
export interface PerformanceRow {
  userId: string; name: string; positionTitle: string | null; depth: number;
  completed: number; onTime: number; late: number; averageDaysLate: number | null; onTimeRate: number | null;
  returnedFromReview: number; openNow: number; overdueNow: number;
}
export interface TeamPerformance { from: string; to: string; days: number; people: PerformanceRow[] }

export type AttentionReason = 'overdue' | 'idle' | 'review' | 'unstarted';
export interface AttentionItem { taskId: string; title: string; personUserId: string | null; personName: string | null; dueDate: string; reason: AttentionReason; days: number; status: string }
export interface TeamAttention { overdueDays: number; idleDays: number; reviewDays: number; items: AttentionItem[] }

export const getTeamPerformance = (opts: { includeIndirect: boolean; days: number }) =>
  apiRequest<TeamPerformance>('GET', '/api/team-performance', { cache: 'no-store', query: { ...opts } });

export const getTeamAttention = (opts: { includeIndirect: boolean; overdueDays: number; idleDays: number; reviewDays: number }) =>
  apiRequest<TeamAttention>('GET', '/api/team-attention', { cache: 'no-store', query: { ...opts } });
