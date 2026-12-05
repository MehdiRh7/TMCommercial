import React, { useCallback, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { AdminCard, Notice, PrimaryButton, SecondaryButton, StatusBadge, inputClass } from '../admin/AdminUi';
import { formatJalaliDay } from '../tasks/taskLookups';
import { appConfirm } from '../../utils/appDialog';
import { showToast } from '../../utils/toast';
import { userErrorMessage } from '../../utils/errorMessages';
import { toPersianDigits } from '../../utils/helpers';
import {
  cancelOrder,
  createOrder,
  finishSandboxPayment,
  getGateway,
  getQuote,
  listInvoices,
  startPayment,
  type PlanInvoice,
  getPlanCatalog,
  listMyOrders,
  ORDER_STATUS_LABEL,
  startTrial as startTrialRequest,
  type PlanOrder,
  getSubscription,
  PLAN_FEATURE_TITLES,
  type PlanInfo,
  type Subscription,
  type SubscriptionStatus,
} from '../../services/plansApi';

const STATUS: Record<SubscriptionStatus, { tone: 'slate' | 'green' | 'amber' | 'red' | 'indigo'; label: string }> = {
  Legacy: { tone: 'slate', label: 'بدون اشتراک (همه‌ی قابلیت‌های این نسخه)' },
  Active: { tone: 'green', label: 'فعال' },
  Trial: { tone: 'indigo', label: 'آزمایشی' },
  Grace: { tone: 'amber', label: 'در مهلت تمدید' },
  ReadOnly: { tone: 'red', label: 'منقضی — فقط خواندنی' },
};

export const money = (value: number) => (value === 0 ? 'رایگان' : `${toPersianDigits(value.toLocaleString('en-US'))} تومان`);
const limit = (value: number | null, unit: string) => (value === null ? 'نامحدود' : `${toPersianDigits(value.toLocaleString('en-US'))} ${unit}`);
const MONTHS = [1, 3, 6, 12];

/** A plain printable page of one invoice (the browser's print dialog saves it as a PDF). */
export function printInvoice(i: PlanInvoice) {
  const esc = (v: string) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
  const w = window.open('', '_blank', 'width=720,height=800');
  if (!w) return;
  const row = (label: string, value: string) => `<tr><td>${esc(label)}</td><td>${esc(value)}</td></tr>`;
  w.document.write(`<!doctype html><html dir="rtl" lang="fa"><head><meta charset="utf-8"><title>${esc(i.number)}</title>
<style>body{font-family:Tahoma,sans-serif;padding:32px}table{border-collapse:collapse;width:100%}td{border:1px solid #cbd5e1;padding:8px}</style></head><body>
<h2>فاکتور ${esc(i.number)}</h2><table>${row('پلن', i.planName)}${row('مدت', `${toPersianDigits(i.months)} ماه`)}${row('از تاریخ', formatJalaliDay(i.periodStart))}
${row('تا تاریخ', formatJalaliDay(i.periodEnd))}${row('مبلغ', money(i.subtotal))}${i.credit > 0 ? row('کسر باقی‌مانده‌ی پلن قبلی', money(i.credit)) : ''}${row(`مالیات (${toPersianDigits(i.taxPercent)}٪)`, money(i.tax))}${row('مبلغ قابل پرداخت', money(i.total))}
${row('نحوه‌ی پرداخت', i.paidBy === 'online' ? 'آنلاین' : 'دستی')}${row('تاریخ صدور', formatJalaliDay(i.issuedAtUtc))}</table></body></html>`);
  w.document.close();
  w.focus();
  w.print();
}
const ORDER_TONE = { Pending: 'amber', Approved: 'green', Rejected: 'red', Cancelled: 'slate' } as const;

/**
 * «اشتراک و پلن» (commercial edition): the organization's own plan and status, and the plans on sale side by side. Whoever
 * manages the membership orders a plan (or starts the 14-day trial); the seller approves the order and the plan starts. Paying online comes later.
 */
export const SubscriptionSection: React.FC<{ canManage: boolean }> = ({ canManage }) => {
  const [plans, setPlans] = useState<PlanInfo[]>([]);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [months, setMonths] = useState(1);
  const [orders, setOrders] = useState<PlanOrder[]>([]);
  const [invoices, setInvoices] = useState<PlanInvoice[]>([]);
  const [sandbox, setSandbox] = useState(false);

  const load = useCallback(() => {
    Promise.all([getPlanCatalog(), getSubscription(), listMyOrders(), listInvoices(), getGateway()])
      .then(([p, s, o, i, g]) => { setPlans(p); setSub(s); setOrders(o); setInvoices(i); setSandbox(g.sandbox); setError(''); })
      .catch((err) => setError(userErrorMessage(err, 'اطلاعات اشتراک خوانده نشد.')));
  }, []);
  useEffect(load, [load]);

  const hasOpenOrder = orders.some((o) => o.status === 'Pending');

  const choose = async (plan: PlanInfo) => {
    setBusy(true);
    try {
      const q = await getQuote(plan.code, months);
      const credit = q.credit > 0 ? `، کسر باقی‌مانده‌ی پلن فعلی ${money(q.credit)}` : '';
      const ok = await appConfirm(`سفارش پلن «${plan.name}» برای ${toPersianDigits(months)} ماه: ${money(q.subtotal)}${credit}، مالیات ${money(q.tax)}؛ جمع ${money(q.total)}. ثبت شود؟${q.isRenewal ? ' (تمدید از پایان دوره‌ی فعلی)' : ''}`);
      if (!ok) return;
      await createOrder({ planCode: plan.code, months });
      showToast('سفارش ثبت شد؛ پس از تأیید، پلن فعال می‌شود.', 'ok');
      load();
    } catch (err) {
      setError(userErrorMessage(err, 'سفارش ثبت نشد.'));
    } finally {
      setBusy(false);
    }
  };

  // The sandbox gateway: a test payment, no real money; the user says whether it succeeded.
  const pay = async (order: PlanOrder) => {
    setBusy(true);
    try {
      const payment = await startPayment(order.id);
      const ok = await appConfirm(`درگاه آزمایشی: پرداخت ${money(payment.amount)} موفق باشد؟ (پول واقعی کم نمی‌شود)`, { confirmLabel: 'پرداخت موفق' });
      await finishSandboxPayment(payment.id, ok);
      showToast('پرداخت انجام شد و پلن فعال شد.', 'ok');
    } catch (err) {
      setError(userErrorMessage(err, 'پرداخت انجام نشد.'));
    } finally {
      setBusy(false);
      load();
    }
  };

  const cancel = async (order: PlanOrder) => {
    if (!(await appConfirm('این سفارش لغو شود؟'))) return;
    setBusy(true);
    try {
      await cancelOrder(order.id);
      load();
    } catch (err) {
      setError(userErrorMessage(err, 'سفارش لغو نشد.'));
    } finally {
      setBusy(false);
    }
  };

  const startTrial = async () => {
    setBusy(true);
    try {
      setSub(await startTrialRequest());
      showToast('دوره‌ی آزمایشی ۱۴ روزه شروع شد.', 'ok');
    } catch (err) {
      setError(userErrorMessage(err, 'دوره‌ی آزمایشی شروع نشد.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminCard className="p-5 sm:p-6 space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">اشتراک و پلن</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed max-w-2xl">
          پلن سازمان تعیین می‌کند چه قابلیت‌هایی در دسترس است و سقف کاربر و فضا چقدر باشد. پرداخت آنلاین به‌زودی اضافه می‌شود؛ فعلاً پلن را مدیر فعال می‌کند.
        </p>
      </div>
      {error && <Notice type="error">{error}</Notice>}

      {sub && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{sub.planName ?? 'بدون پلن'}</span>
            <StatusBadge tone={STATUS[sub.status].tone}>{STATUS[sub.status].label}</StatusBadge>
            {sub.validUntil && (
              <span className="text-xs text-slate-500">
                اعتبار تا {formatJalaliDay(sub.validUntil)}
                {sub.daysLeft !== null && sub.daysLeft >= 0 ? ` (${toPersianDigits(sub.daysLeft)} روز مانده)` : ''}
              </span>
            )}
          </div>
          {sub.status === 'Grace' && <Notice type="info">اشتراک تمام شده و تا {formatJalaliDay(sub.graceEndsOn)} مهلت دارید؛ بعد از آن سازمان فقط‌خواندنی می‌شود. پلن را تمدید کنید.</Notice>}
          {sub.status === 'ReadOnly' && <Notice type="error">اشتراک تمام شده است. اطلاعات قابل مشاهده است ولی تغییر فعالیت‌ها ممکن نیست؛ برای ادامه پلن را تمدید کنید.</Notice>}
          {sub.status === 'Trial' && <Notice type="info">در دوره‌ی آزمایشی همه‌ی قابلیت‌ها فعال است. پیش از پایان دوره یک پلن انتخاب کنید.</Notice>}
        </div>
      )}

      {canManage && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            مدت
            <select className={`${inputClass} !w-auto !py-1.5`} value={months} onChange={(e) => setMonths(Number(e.target.value))}>
              {MONTHS.map((m) => <option key={m} value={m}>{toPersianDigits(m)} ماه</option>)}
            </select>
          </label>
          {sub?.trialAvailable && <SecondaryButton type="button" disabled={busy} onClick={() => void startTrial()}>شروع دوره‌ی آزمایشی ۱۴ روزه</SecondaryButton>}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const current = sub?.planCode === plan.code && !sub.isTrial;
          return (
            <div key={plan.id} className={`flex flex-col gap-3 p-4 rounded-2xl border ${current ? 'border-indigo-400 bg-indigo-50/40 dark:bg-indigo-950/20' : 'border-slate-200 dark:border-slate-700'}`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">{plan.name}</h4>
                  {current && <StatusBadge tone="indigo">پلن فعلی</StatusBadge>}
                </div>
                {plan.description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{plan.description}</p>}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                <div><b className="text-base text-slate-900 dark:text-white">{money(plan.monthlyPrice)}</b> / ماه</div>
                <div>سالانه: {money(plan.yearlyPrice)}</div>
              </div>
              <ul className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
                <li>کاربر: {limit(plan.maxUsers, 'نفر')}</li>
                <li>فضای فایل: {limit(plan.maxStorageMb === null ? null : Math.round(plan.maxStorageMb / 1024), 'گیگابایت')}</li>
                {plan.features.length === 0 && <li className="text-slate-400">بدون قابلیت‌های ویژه</li>}
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />{PLAN_FEATURE_TITLES[f] ?? f}</li>
                ))}
              </ul>
              {canManage && (
                <PrimaryButton type="button" disabled={busy || hasOpenOrder} onClick={() => void choose(plan)} className="mt-auto">
                  {current ? 'سفارش تمدید' : 'سفارش این پلن'}
                </PrimaryButton>
              )}
            </div>
          );
        })}
      </div>

      {orders.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">سفارش‌ها</h4>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <b>{o.planName}</b>
                <span>{toPersianDigits(o.months)} ماه</span>
                <span>{money(o.total)} (با مالیات {toPersianDigits(o.taxPercent)}٪{o.credit > 0 ? `، پس از کسر ${money(o.credit)}` : ''})</span>
                <StatusBadge tone={ORDER_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</StatusBadge>
                {o.decisionNote && <span className="text-slate-500">{o.decisionNote}</span>}
                {o.status === 'Pending' && canManage && sandbox && <PrimaryButton type="button" disabled={busy} onClick={() => void pay(o)}>پرداخت آنلاین (آزمایشی)</PrimaryButton>}
                {o.status === 'Pending' && canManage && <SecondaryButton type="button" disabled={busy} onClick={() => void cancel(o)}>لغو سفارش</SecondaryButton>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {invoices.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">فاکتورها</h4>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {invoices.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <b dir="ltr">{i.number}</b>
                <span>{i.planName} — {toPersianDigits(i.months)} ماه</span>
                <span>مبلغ {money(i.subtotal)}{i.credit > 0 ? ` − ${money(i.credit)}` : ''} + مالیات {money(i.tax)} = <b>{money(i.total)}</b></span>
                <span className="text-slate-500">{formatJalaliDay(i.issuedAtUtc)}</span>
                <SecondaryButton type="button" onClick={() => printInvoice(i)}>چاپ</SecondaryButton>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AdminCard>
  );
};
