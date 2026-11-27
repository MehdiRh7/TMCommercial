import React, { useCallback, useEffect, useState } from 'react';
import { History, KeyRound, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { AdminCard, AdminDialog, Field, IconAction, inputClass, Notice, PrimaryButton, SecondaryButton, StatusBadge, Toggle } from '../admin/AdminUi';
import { appConfirm } from '../../utils/appDialog';
import { showToast } from '../../utils/toast';
import { userErrorMessage } from '../../utils/errorMessages';
import { formatToJalali, toPersianDigits } from '../../utils/helpers';
import {
  createWebhook,
  deleteWebhook,
  listWebhookDeliveries,
  listWebhookEvents,
  listWebhooks,
  pingWebhook,
  rotateWebhookSecret,
  updateWebhook,
  WEBHOOK_EVENT_LABELS,
  type Webhook,
  type WebhookDelivery,
} from '../../services/webhooksApi';

const eventLabel = (e: string) => WEBHOOK_EVENT_LABELS[e] || e;

/** «وب‌هوک‌ها»: addresses that receive signed notifications of task events (secret shown once, ping, delivery log). */
export const WebhooksSection: React.FC = () => {
  const [hooks, setHooks] = useState<Webhook[] | null>(null);
  const [events, setEvents] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Webhook | 'new' | null>(null);
  const [secret, setSecret] = useState<{ name: string; secret: string } | null>(null);
  const [deliveriesOf, setDeliveriesOf] = useState<Webhook | null>(null);

  const load = useCallback(() => {
    listWebhooks().then((h) => { setHooks(h); setError(''); }).catch((err) => setError(userErrorMessage(err, 'وب‌هوک‌ها خوانده نشد.')));
  }, []);
  useEffect(load, [load]);
  useEffect(() => { listWebhookEvents().then(setEvents).catch(() => setEvents(Object.keys(WEBHOOK_EVENT_LABELS).filter((e) => e !== 'ping'))); }, []);

  const remove = async (h: Webhook) => {
    if (!(await appConfirm(`وب‌هوک «${h.name}» حذف شود؟`, { confirmLabel: 'حذف', danger: true }))) return;
    try { await deleteWebhook(h.id); load(); showToast('وب‌هوک حذف شد.', 'ok'); } catch (err) { showToast(userErrorMessage(err, 'حذف انجام نشد.'), 'error'); }
  };
  const ping = async (h: Webhook) => {
    try { await pingWebhook(h.id); showToast('پیام آزمایشی در صف ارسال قرار گرفت؛ نتیجه در «ارسال‌ها» دیده می‌شود.', 'ok'); } catch (err) { showToast(userErrorMessage(err, 'آزمایش انجام نشد.'), 'error'); }
  };
  const rotate = async (h: Webhook) => {
    if (!(await appConfirm(`کلید امضای «${h.name}» عوض شود؟ گیرنده باید کلید تازه را جایگزین کند.`, { confirmLabel: 'تعویض کلید' }))) return;
    try { const r = await rotateWebhookSecret(h.id); setSecret({ name: h.name, secret: r.secret }); } catch (err) { showToast(userErrorMessage(err, 'کلید عوض نشد.'), 'error'); }
  };

  return (
    <AdminCard className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">وب‌هوک‌ها</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed max-w-2xl">
            رخدادهای فعالیت‌ها (ساخته شدن، تغییر وضعیت، خاتمه، بایگانی، تصمیم بازبینی) به یک نشانی https در سامانه‌ی دیگری فرستاده می‌شوند. هر پیام با کلید مخفی امضا می‌شود؛ کلید فقط یک بار نمایش داده می‌شود.
          </p>
        </div>
        <PrimaryButton type="button" onClick={() => setEditing('new')} className="shrink-0"><Plus className="w-4 h-4" />وب‌هوک جدید</PrimaryButton>
      </div>
      {error && <Notice type="error">{error}</Notice>}
      {hooks && hooks.length === 0 && <p className="p-6 text-center text-sm text-slate-400 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">هنوز وب‌هوکی تعریف نشده است.</p>}
      <ul className="space-y-2.5">
        {(hooks || []).map((h) => (
          <li key={h.id} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex-1 min-w-0">{h.name}</span>
              {!h.isActive && <StatusBadge tone="amber">غیرفعال</StatusBadge>}
              {h.consecutiveFailures > 0 && <StatusBadge tone="red">{toPersianDigits(h.consecutiveFailures)} ارسال ناموفق پیاپی</StatusBadge>}
              <IconAction icon={Send} label="ارسال آزمایشی" onClick={() => ping(h)} />
              <IconAction icon={History} label="ارسال‌ها" onClick={() => setDeliveriesOf(h)} />
              <IconAction icon={KeyRound} label="تعویض کلید" onClick={() => rotate(h)} />
              <IconAction icon={Pencil} label="ویرایش" onClick={() => setEditing(h)} />
              <IconAction icon={Trash2} label="حذف" tone="rose" onClick={() => remove(h)} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 break-all" dir="ltr">{h.url}</p>
            <p className="text-xs text-slate-600 dark:text-slate-300">رخدادها: {h.events.length ? h.events.map(eventLabel).join('، ') : 'همه'}</p>
            {h.lastDeliveredAtUtc && <p className="text-[11px] text-slate-400">آخرین ارسال موفق: {formatToJalali(h.lastDeliveredAtUtc)}</p>}
          </li>
        ))}
      </ul>
      {editing && (
        <WebhookDialog
          hook={editing === 'new' ? null : editing}
          events={events}
          onClose={() => setEditing(null)}
          onSaved={(created) => { setEditing(null); load(); if (created) setSecret(created); }}
        />
      )}
      {secret && (
        <AdminDialog title={`کلید امضای «${secret.name}»`} onClose={() => setSecret(null)} footer={<PrimaryButton type="button" onClick={() => setSecret(null)}>یادداشت کردم</PrimaryButton>}>
          <Notice type="info">این کلید فقط همین یک بار نمایش داده می‌شود. آن را در سامانه‌ی گیرنده ذخیره کنید.</Notice>
          <code className="block p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs break-all select-all" dir="ltr">{secret.secret}</code>
        </AdminDialog>
      )}
      {deliveriesOf && <DeliveriesDialog hook={deliveriesOf} onClose={() => setDeliveriesOf(null)} />}
    </AdminCard>
  );
};

const WebhookDialog: React.FC<{
  hook: Webhook | null;
  events: string[];
  onClose: () => void;
  onSaved: (created: { name: string; secret: string } | null) => void;
}> = ({ hook, events, onClose, onSaved }) => {
  const [name, setName] = useState(hook?.name || '');
  const [url, setUrl] = useState(hook?.url || 'https://');
  const [chosen, setChosen] = useState<string[]>(hook?.events || []);
  const [active, setActive] = useState(hook?.isActive ?? true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const toggle = (e: string) => setChosen((c) => (c.includes(e) ? c.filter((x) => x !== e) : [...c, e]));
  const save = async () => {
    if (!name.trim()) { setError('نام را بنویسید.'); return; }
    if (!/^https:\/\/.+/i.test(url.trim())) { setError('نشانی باید با https شروع شود.'); return; }
    setSaving(true);
    try {
      const input = { name: name.trim(), url: url.trim(), events: chosen, isActive: active };
      if (hook) { await updateWebhook(hook.id, input); onSaved(null); showToast('وب‌هوک ذخیره شد.', 'ok'); }
      else { const r = await createWebhook(input); onSaved({ name: r.webhook.name, secret: r.secret }); }
    } catch (err) {
      setError(userErrorMessage(err, 'وب‌هوک ذخیره نشد.'));
    } finally {
      setSaving(false);
    }
  };
  return (
    <AdminDialog
      title={hook ? 'ویرایش وب‌هوک' : 'وب‌هوک جدید'}
      onClose={onClose}
      footer={<><SecondaryButton type="button" onClick={onClose}>انصراف</SecondaryButton><PrimaryButton type="button" disabled={saving} onClick={save}>ذخیره</PrimaryButton></>}
    >
      {error && <Notice type="error">{error}</Notice>}
      <Field label="نام"><input id="wh-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} /></Field>
      <Field label="نشانی (https)"><input id="wh-url" className={inputClass} dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} maxLength={500} /></Field>
      <div className="space-y-1.5">
        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">رخدادها (هیچ‌کدام: همه)</p>
        <div className="flex flex-wrap gap-2">
          {events.map((e) => (
            <label key={e} className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input type="checkbox" checked={chosen.includes(e)} onChange={() => toggle(e)} /> {eventLabel(e)}
            </label>
          ))}
        </div>
      </div>
      <Toggle label="فعال" checked={active} onChange={setActive} />
    </AdminDialog>
  );
};

const DeliveriesDialog: React.FC<{ hook: Webhook; onClose: () => void }> = ({ hook, onClose }) => {
  const [items, setItems] = useState<WebhookDelivery[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { listWebhookDeliveries(hook.id).then(setItems).catch((err) => setError(userErrorMessage(err, 'ارسال‌ها خوانده نشد.'))); }, [hook.id]);
  return (
    <AdminDialog title={`ارسال‌های «${hook.name}»`} onClose={onClose} footer={<SecondaryButton type="button" onClick={onClose}>بستن</SecondaryButton>}>
      {error && <Notice type="error">{error}</Notice>}
      {items && items.length === 0 && <p className="text-sm text-slate-400">هنوز چیزی ارسال نشده است.</p>}
      <ul className="space-y-2 max-h-[60vh] overflow-y-auto">
        {(items || []).map((d) => (
          <li key={d.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <b className="flex-1">{eventLabel(d.eventType)}</b>
              {d.delivered ? <StatusBadge tone="green">رسید</StatusBadge> : d.gaveUp ? <StatusBadge tone="red">ناموفق (رها شد)</StatusBadge> : <StatusBadge tone="amber">در صف تلاش دوباره</StatusBadge>}
            </div>
            <p className="text-slate-500">{formatToJalali(d.createdAtUtc)} · {toPersianDigits(d.attempts)} تلاش{d.lastStatusCode ? ` · پاسخ ${toPersianDigits(d.lastStatusCode)}` : ''}</p>
            {d.lastError && !d.delivered && <p className="text-rose-600 dark:text-rose-400 break-all" dir="ltr">{d.lastError}</p>}
          </li>
        ))}
      </ul>
    </AdminDialog>
  );
};
