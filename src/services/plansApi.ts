// Plans and subscriptions (commercial edition, GET /api/plans/...): the plans on sale, the organization's own
// plan and, for those who manage the membership, giving the organization a plan.
import { apiRequest } from './nexusApi';

export interface PlanInfo {
  id: string;
  code: string;
  name: string;
  description: string | null;
  monthlyPrice: number;
  yearlyPrice: number;
  maxUsers: number | null;
  maxStorageMb: number | null;
  features: string[];
  isActive: boolean;
  isPublic: boolean;
  sortOrder: number;
}

export type SubscriptionStatus = 'Legacy' | 'Active' | 'Trial' | 'Grace' | 'ReadOnly';

export interface Subscription {
  status: SubscriptionStatus;
  legacy: boolean;
  planCode: string | null;
  planName: string | null;
  isTrial: boolean;
  startsOn: string | null;
  validUntil: string | null;
  graceEndsOn: string | null;
  daysLeft: number | null;
  features: string[];
  trialAvailable: boolean;
}

export const getPlanCatalog = () => apiRequest<PlanInfo[]>('GET', '/api/plans/catalog', { cache: 'no-store' });
export const getSubscription = () => apiRequest<Subscription>('GET', '/api/plans/subscription', { cache: 'no-store' });
export const assignPlan = (input: { planCode: string; months?: number; trial?: boolean }) =>
  apiRequest<Subscription>('PUT', '/api/plans/subscription', { body: input });

/** Persian names of the features a plan can include. */
export const PLAN_FEATURE_TITLES: Record<string, string> = {
  ExecutiveDashboard: 'داشبورد مدیریتی',
  TaskPlanning: 'گانت و مسیر بحرانی',
  AuditTrail: 'ردپای تغییرات',
  TeamCapacity: 'ظرفیت زیرمجموعه',
  DeadlineExtensions: 'درخواست تمدید مهلت',
  TaskPool: 'استخر فعالیت',
  PerformanceReport: 'گزارش عملکرد',
  Escalation: 'فهرست توجه و ارجاع',
  Okr: 'اهداف و نتایج کلیدی (OKR)',
  PendingStatus: 'وضعیت «در انتظار»',
  Automation: 'اتوماسیون',
  Webhooks: 'وب‌هوک',
};
