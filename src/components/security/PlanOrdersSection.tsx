import React, { useCallback, useEffect, useState } from 'react';
import { AdminCard, Notice, PrimaryButton, SecondaryButton, StatusBadge } from '../admin/AdminUi';
import { appConfirm, appPrompt } from '../../utils/appDialog';
import { showToast } from '../../utils/toast';
import { userErrorMessage } from '../../utils/errorMessages';
import { toPersianDigits } from '../../utils/helpers';
import { printInvoice, money } from './SubscriptionSection';
import { formatJalaliDay } from '../tasks/taskLookups';
import { approveOrder, listAllInvoices, listAllOrders, listLeads, markLeadHandled, ORDER_STATUS_LABEL, rejectOrder, type PlanInvoice, type PlanLead, type PlanOrder } from '../../services/plansApi';

const TONE = { Pending: 'amber', Approved: 'green', Rejected: 'red', Cancelled: 'slate' } as const;

/** «سفارش‌های پلن» (seller, permission Plans.Manage): every organization's orders; approving one gives that organization the plan. */
export const PlanOrdersSection: React.FC = () => {
  const [orders, setOrders] = useState<PlanOrder[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [invoices, setInvoices] = useState<PlanInvoice[]>([]);
  const [leads, setLeads] = useState<PlanLead[]>([]);

  const load = useCallback(() => {
    Promise.all([listAllOrders(), listAllInvoices(), listLeads()])
      .then(([o, i, l]) => { setOrders(o); setInvoices(i); setLeads(l); setError(''); })
      .catch((err) => setError(userErrorMessage(err, 'سفارش‌ها خوانده نشد.')));
  }, []);
  useEffect(load, [load]);

  const run = async (action: () => Promise<unknown>, done: string, failed: string) => {
    setBusy(true);
    try {
      await action();
      showToast(done, 'ok');
      load();
    } catch (err) {
      setError(userErrorMessage(err, failed));
    } finally {
      setBusy(false);
    }
  };

  const approve = async (o: PlanOrder) => {
    if (!(await appConfirm(`پرداخت سفارش «${o.planName}» (${toPersianDigits(o.total.toLocaleString('en-US'))} تومان) دریافت شده و پلن فعال شود؟`))) return;
    await run(() => approveOrder(o.id), 'سفارش تأیید و پلن فعال شد.', 'سفارش تأیید نشد.');
  };

  const reject = async (o: PlanOrder) => {
    const note = await appPrompt('دلیل رد سفارش:');
    if (!note?.trim()) return;
    await run(() => rejectOrder(o.id, note.trim()), 'سفارش رد شد.', 'سفارش رد نشد.');
  };

  return (
    <AdminCard className="p-5 sm:p-6 space-y-4">
      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">درخواست‌های خرید از صفحه‌ی پلن‌ها</h3>
      {leads.length === 0 && <p className="text-xs text-slate-500">درخواستی نرسیده است.</p>}
      <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {leads.map((l) => (
          <li key={l.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 py-2 ${l.handled ? 'opacity-50' : ''}`}>
            <b>{l.organization}</b>
            <span>{l.contactName}</span>
            <span dir="ltr">{l.phone}</span>
            {l.email && <span dir="ltr">{l.email}</span>}
            {l.planCode && <span>پلن: {l.planCode}</span>}
            {l.wantsTrial && <StatusBadge tone="indigo">آزمایشی</StatusBadge>}
            {l.note && <span className="text-slate-500">{l.note}</span>}
            <span className="text-slate-400">{formatJalaliDay(l.createdAtUtc)}</span>
            {!l.handled && <SecondaryButton type="button" disabled={busy} className="ms-auto" onClick={() => void run(() => markLeadHandled(l.id), 'ثبت شد.', 'ثبت نشد.')}>رسیدگی شد</SecondaryButton>}
          </li>
        ))}
      </ul>
      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">سفارش‌ها و فاکتورها</h3>
      {error && <Notice type="error">{error}</Notice>}
      {orders.length === 0 && <p className="text-xs text-slate-500">سفارشی ثبت نشده است.</p>}
      <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {orders.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <b>{o.planName}</b>
            <span>{toPersianDigits(o.months)} ماه</span>
            <span>{toPersianDigits(o.total.toLocaleString('en-US'))} تومان</span>
            <span className="text-slate-500">{o.requestedByName ?? ''}</span>
            <span className="text-slate-400" dir="ltr">{o.tenantId.slice(0, 8)}</span>
            <StatusBadge tone={TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</StatusBadge>
            {o.decisionNote && <span className="text-slate-500">{o.decisionNote}</span>}
            {o.status === 'Pending' && (
              <span className="flex gap-2 ms-auto">
                <PrimaryButton type="button" disabled={busy} onClick={() => void approve(o)}>تأیید</PrimaryButton>
                <SecondaryButton type="button" disabled={busy} onClick={() => void reject(o)}>رد</SecondaryButton>
              </span>
            )}
          </li>
        ))}
      </ul>
      <h3 className="text-base font-extrabold text-slate-900 dark:text-white pt-2">فاکتورها</h3>
      {invoices.length === 0 && <p className="text-xs text-slate-500">فاکتوری صادر نشده است.</p>}
      <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {invoices.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <b dir="ltr">{i.number}</b>
            <span>{i.planName} — {toPersianDigits(i.months)} ماه</span>
            <span>{money(i.total)} (مالیات {money(i.tax)})</span>
            <span className="text-slate-500">{i.paidBy === 'online' ? 'آنلاین' : 'دستی'} · {formatJalaliDay(i.issuedAtUtc)}</span>
            <span className="text-slate-400" dir="ltr">{i.tenantId.slice(0, 8)}</span>
            <SecondaryButton type="button" onClick={() => printInvoice(i)}>چاپ</SecondaryButton>
          </li>
        ))}
      </ul>
    </AdminCard>
  );
};
