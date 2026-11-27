// Webhooks (TaskManagement): outgoing, signed notifications of task events to an https address.
// GET/POST/PUT/DELETE /api/task-management/webhooks, /{id}/ping, /{id}/rotate-secret, /{id}/deliveries.
import { apiRequest } from './nexusApi';

const TASK_MANAGEMENT_BASE = '/api/task-management';

const BASE = `${TASK_MANAGEMENT_BASE}/webhooks`;

export const WEBHOOK_PERMISSION = 'Webhooks.Manage';

export interface Webhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  isActive: boolean;
  consecutiveFailures: number;
  lastDeliveredAtUtc: string | null;
}

export interface WebhookWithSecret {
  webhook: Webhook;
  secret: string;
}

export interface WebhookDelivery {
  id: string;
  eventType: string;
  attempts: number;
  delivered: boolean;
  gaveUp: boolean;
  lastStatusCode: number | null;
  lastError: string | null;
  createdAtUtc: string;
  deliveredAtUtc: string | null;
}

export interface SaveWebhook {
  name: string;
  url: string;
  events: string[];
  isActive: boolean;
}

export const WEBHOOK_EVENT_LABELS: Record<string, string> = {
  'task.created': 'ساخته شدن فعالیت',
  'task.status_changed': 'تغییر وضعیت فعالیت',
  'task.completed': 'خاتمه‌ی فعالیت',
  'task.archived': 'بایگانی فعالیت',
  'task.review_decided': 'تصمیم بازبینی',
  ping: 'آزمایش اتصال',
};

export const listWebhookEvents = () => apiRequest<string[]>('GET', `${BASE}/events`, { cache: 'no-store' });
export const listWebhooks = () => apiRequest<Webhook[]>('GET', BASE, { cache: 'no-store' });
export const createWebhook = (input: SaveWebhook) => apiRequest<WebhookWithSecret>('POST', BASE, { body: input });
export const updateWebhook = (id: string, input: SaveWebhook) => apiRequest<Webhook>('PUT', `${BASE}/${id}`, { body: input });
export const deleteWebhook = (id: string) => apiRequest<void>('DELETE', `${BASE}/${id}`);
export const pingWebhook = (id: string) => apiRequest<unknown>('POST', `${BASE}/${id}/ping`);
export const rotateWebhookSecret = (id: string) => apiRequest<WebhookWithSecret>('POST', `${BASE}/${id}/rotate-secret`);
export const listWebhookDeliveries = (id: string) => apiRequest<WebhookDelivery[]>('GET', `${BASE}/${id}/deliveries`, { cache: 'no-store' });
