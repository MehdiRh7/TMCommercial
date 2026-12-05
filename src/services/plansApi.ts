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
export interface PublicPlans { plans: PlanInfo[]; taxPercent: number; contact: string | null }
/** The plans before signing in (404 where the host does not sell plans). */
export const getPublicPlans = () => apiRequest<PublicPlans>('GET', '/api/plans/public', { cache: 'no-store', auth: false });
export interface LeadInput { organization: string; contactName: string; phone: string; email?: string; planCode?: string; wantsTrial: boolean; note?: string }
/** A visitor asks to buy or try a plan (no sign-in). */
export const sendPlanRequest = (input: LeadInput) => apiRequest<void>('POST', '/api/plans/public/leads', { body: input, auth: false });
export interface PlanLead extends LeadInput { id: string; createdAtUtc: string; handled: boolean }
export const listLeads = () => apiRequest<PlanLead[]>('GET', '/api/plans/admin/leads', { cache: 'no-store' });
export const markLeadHandled = (id: string) => apiRequest<void>('POST', `/api/plans/admin/leads/${id}/handled`);
export const getSubscription = () => apiRequest<Subscription>('GET', '/api/plans/subscription', { cache: 'no-store' });
export const startTrial = () => apiRequest<Subscription>('POST', '/api/plans/subscription/trial');

export type OrderStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface PlanOrder {
  id: string;
  tenantId: string;
  planCode: string;
  planName: string;
  months: number;
  subtotal: number;
  credit: number;
  taxPercent: number;
  tax: number;
  total: number;
  reference: string | null;
  status: OrderStatus;
  requestedByUserId: string;
  requestedByName: string | null;
  createdAtUtc: string;
  decidedAtUtc: string | null;
  decisionNote: string | null;
}

export const listMyOrders = () => apiRequest<PlanOrder[]>('GET', '/api/plans/orders', { cache: 'no-store' });
export const createOrder = (input: { planCode: string; months: number; reference?: string }) =>
  apiRequest<PlanOrder>('POST', '/api/plans/orders', { body: input });
export interface PlanQuote { planCode: string; planName: string; months: number; subtotal: number; credit: number; taxPercent: number; tax: number; total: number; isRenewal: boolean }
export const getQuote = (planCode: string, months: number) =>
  apiRequest<PlanQuote>('GET', `/api/plans/orders/quote?planCode=${encodeURIComponent(planCode)}&months=${months}`, { cache: 'no-store' });
export const cancelOrder = (id: string) => apiRequest<PlanOrder>('POST', `/api/plans/orders/${id}/cancel`);

export interface PlanPayment { id: string; orderId: string; amount: number; gateway: string; status: string }
export interface PlanInvoice {
  id: string; number: string; orderId: string; tenantId: string; planName: string; months: number; periodStart: string; periodEnd: string;
  subtotal: number; credit: number; taxPercent: number; tax: number; total: number; paidBy: 'online' | 'manual'; issuedAtUtc: string;
}

export const getGateway = () => apiRequest<{ sandbox: boolean }>('GET', '/api/plans/gateway', { cache: 'no-store' });
export const startPayment = (orderId: string) => apiRequest<PlanPayment>('POST', `/api/plans/orders/${orderId}/pay`);
export const finishSandboxPayment = (paymentId: string, success: boolean) =>
  apiRequest<PlanOrder>('POST', `/api/plans/payments/${paymentId}/sandbox`, { body: { success } });
export const listInvoices = () => apiRequest<PlanInvoice[]>('GET', '/api/plans/invoices', { cache: 'no-store' });

// The seller's side (permission Plans.Manage): every organization's orders.
export const listAllOrders = (status?: OrderStatus) =>
  apiRequest<PlanOrder[]>('GET', `/api/plans/admin/orders${status ? `?status=${status}` : ''}`, { cache: 'no-store' });
export const listAllInvoices = () => apiRequest<PlanInvoice[]>('GET', '/api/plans/admin/invoices', { cache: 'no-store' });
export const approveOrder = (id: string, note?: string) => apiRequest<PlanOrder>('POST', `/api/plans/admin/orders/${id}/approve`, { body: { note } });
export const rejectOrder = (id: string, note: string) => apiRequest<PlanOrder>('POST', `/api/plans/admin/orders/${id}/reject`, { body: { note } });

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  Pending: 'در انتظار بررسی',
  Approved: 'تأیید شد',
  Rejected: 'رد شد',
  Cancelled: 'لغو شد',
};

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
