import React, { useCallback, useEffect, useState } from 'react';
import { Check, FileText, HardDrive, ReceiptText, Sparkles, Users } from 'lucide-react';
import { AdminCard, Notice, PrimaryButton, SecondaryButton, StatusBadge, inputClass } from '../admin/AdminUi';
import { loadEdition } from '../../services/editionApi';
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
      .then(([p, s, o, i, g]) => { setPlans(p); setSub(s); setOrders(o); setInvoices(i); setSandbox(g.sandbox); setError(''); void loadEdition(); })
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
      void loadEdition(); // the menus follow the new plan at once
      showToast('دوره‌ی آزمایشی ۱۴ روزه شروع شد.', 'ok');
    } catch (err) {
      setError(userErrorMessage(err, 'دوره‌ی آزمایشی شروع نشد.'));
    } finally {
      setBusy(false);
    }
  };

  const accent = { background: 'var(--ifa-yellow)', color: 'var(--ifa-charcoal)' } as const;
  const planTone = sub?.status === 'ReadOnly' ? 'from-rose-700 to-rose-900' : sub?.status === 'Grace' ? 'from-amber-600 to-amber-800' : 'from-[#363636] to-[#1f1e1c]';

  return (
    <div className="space-y-6">
      {error && <Notice type="error">{error}</Notice>}

      {/* The plan the organization has now */}
      <section className={`relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white bg-gradient-to-l ${planTone}`}>
        <div aria-hidden="true" className="absolute -top-16 -left-12 w-56 h-56 rounded-full opacity-90" style={{ background: 'var(--ifa-yellow)', borderRadius: '48% 52% 62% 38% / 52% 44% 56% 48%' }} />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-white/70"><Sparkles className="w-4 h-4" style={{ color: 'var(--ifa-yellow)' }} />اشتراک و پلن</p>
            <h2 className="text-2xl sm:text-3xl font-black">{sub?.planName ?? 'بدون پلن'}</h2>
            {sub && <StatusBadge tone={STATUS[sub.status].tone}>{STATUS[sub.status].label}</StatusBadge>}
            {sub?.validUntil && (
              <p className="text-sm text-white/80">
                اعتبار تا {formatJalaliDay(sub.validUntil)}
                {sub.daysLeft !== null && sub.daysLeft >= 0 ? ` — ${toPersianDigits(sub.daysLeft)} روز مانده` : ''}
              </p>
            )}
          </div>
          {canManage && sub?.trialAvailable && (
            <button type="button" disabled={busy} onClick={() => void startTrial()} className="h-11 px-5 rounded-xl text-sm font-extrabold cursor-pointer shadow-lg disabled:opacity-60" style={accent}>
              شروع دوره‌ی آزمایشی ۱۴ روزه
            </button>
          )}
        </div>
      </section>
      {sub?.status === 'Grace' && <Notice type="info">اشتراک تمام شده و تا {formatJalaliDay(sub.graceEndsOn)} مهلت دارید؛ بعد از آن سازمان فقط‌خواندنی می‌شود. پلن را تمدید کنید.</Notice>}
      {sub?.status === 'ReadOnly' && <Notice type="error">اشتراک تمام شده است. اطلاعات قابل مشاهده است ولی تغییر فعالیت‌ها ممکن نیست؛ برای ادامه پلن را تمدید کنید.</Notice>}
      {sub?.status === 'Trial' && <Notice type="info">در دوره‌ی آزمایشی همه‌ی قابلیت‌ها فعال است. پیش از پایان دوره یک پلن انتخاب کنید.</Notice>}

      {/* The plans */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">پلن‌ها</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">پلن و مدت را انتخاب کنید؛ سفارش ثبت و با پرداخت، پلن فعال می‌شود.</p>
          </div>
          {canManage && (
            <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800" role="group" aria-label="مدت">
              {MONTHS.map((m) => (
                <button key={m} type="button" aria-pressed={months === m} onClick={() => setMonths(m)}
                  className={`px-4 h-9 rounded-xl text-xs font-bold cursor-pointer transition-colors ${months === m ? 'text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
                  style={months === m ? { background: 'var(--ifa-charcoal)' } : undefined}>
                  {toPersianDigits(m)} ماه
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {plans.map((plan) => {
            const current = sub?.planCode === plan.code && !sub.isTrial;
            return (
              <article key={plan.id} className={`relative flex flex-col gap-4 p-5 rounded-3xl bg-white dark:bg-slate-900 border-2 transition-shadow hover:shadow-lg ${current ? '' : 'border-slate-200 dark:border-slate-700'}`}
                style={current ? { borderColor: 'var(--ifa-yellow)' } : undefined}>
                {current && <span className="absolute -top-3 right-5 px-3 py-1 rounded-full text-[11px] font-black" style={accent}>پلن فعلی</span>}
                <div>
                  <h4 className="text-lg font-black text-slate-900 dark:text-white">{plan.name}</h4>
                  {plan.description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed min-h-[2.5rem]">{plan.description}</p>}
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black tabular-nums text-slate-900 dark:text-white">{money(plan.monthlyPrice)}</span>
                    <span className="text-xs text-slate-500">/ ماه</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">سالانه: {money(plan.yearlyPrice)}</p>
                </div>
                <ul className="text-xs text-slate-700 dark:text-slate-200 space-y-2">
                  <li className="flex items-center gap-2"><Users className="w-4 h-4 text-slate-400 shrink-0" />{limit(plan.maxUsers, 'کاربر')}</li>
                  <li className="flex items-center gap-2"><HardDrive className="w-4 h-4 text-slate-400 shrink-0" />{limit(plan.maxStorageMb === null ? null : Math.round(plan.maxStorageMb / 1024), 'گیگابایت فضا')}</li>
                  {plan.features.length === 0 && <li className="text-slate-400 ps-6">بدون قابلیت‌های ویژه</li>}
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600 shrink-0" />{PLAN_FEATURE_TITLES[f] ?? f}</li>
                  ))}
                </ul>
                {canManage && (
                  <button type="button" disabled={busy || hasOpenOrder} onClick={() => void choose(plan)}
                    className="mt-auto h-11 rounded-xl text-sm font-extrabold cursor-pointer transition disabled:opacity-50 hover:brightness-105" style={accent}>
                    {current ? 'سفارش تمدید' : 'سفارش این پلن'}
                  </button>
                )}
              </article>
            );
          })}
        </div>
        {hasOpenOrder && <p className="text-xs text-amber-700 dark:text-amber-400">یک سفارش باز دارید؛ پس از نتیجه‌ی آن می‌توانید سفارش تازه بدهید.</p>}
      </section>

      {orders.length > 0 && (
        <AdminCard className="p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-black text-slate-900 dark:text-white"><ReceiptText className="w-5 h-5 text-slate-400" />سفارش‌ها</h3>
          <ul className="space-y-2">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                <b className="text-sm">{o.planName}</b>
                <span>{toPersianDigits(o.months)} ماه</span>
                <span className="font-bold">{money(o.total)}</span>
                <span className="text-slate-500">با مالیات {toPersianDigits(o.taxPercent)}٪{o.credit > 0 ? `، پس از کسر ${money(o.credit)}` : ''}</span>
                <StatusBadge tone={ORDER_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</StatusBadge>
                {o.decisionNote && <span className="text-slate-500">{o.decisionNote}</span>}
                {o.status === 'Pending' && canManage && (
                  <span className="flex gap-2 ms-auto">
                    {sandbox && <PrimaryButton type="button" disabled={busy} onClick={() => void pay(o)}>پرداخت آنلاین (آزمایشی)</PrimaryButton>}
                    <SecondaryButton type="button" disabled={busy} onClick={() => void cancel(o)}>لغو سفارش</SecondaryButton>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </AdminCard>
      )}

      {invoices.length > 0 && (
        <AdminCard className="p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-black text-slate-900 dark:text-white"><FileText className="w-5 h-5 text-slate-400" />فاکتورها</h3>
          <ul className="space-y-2">
            {invoices.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                <b dir="ltr" className="text-sm">{i.number}</b>
                <span>{i.planName} — {toPersianDigits(i.months)} ماه</span>
                <span>مبلغ {money(i.subtotal)}{i.credit > 0 ? ` − ${money(i.credit)}` : ''} + مالیات {money(i.tax)} = <b>{money(i.total)}</b></span>
                <span className="text-slate-500">{formatJalaliDay(i.issuedAtUtc)}</span>
                <SecondaryButton type="button" className="ms-auto" onClick={() => printInvoice(i)}>چاپ</SecondaryButton>
              </li>
            ))}
          </ul>
        </AdminCard>
      )}
    </div>
  );
};
