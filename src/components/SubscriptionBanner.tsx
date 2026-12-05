import React, { useEffect, useState } from 'react';
import { getSubscription, type Subscription } from '../services/plansApi';
import { toPersianDigits } from '../utils/helpers';

const SOON_DAYS = 14;

/** A reminder for whoever manages the membership: the plan ends soon, is in its grace days, or has ended (read-only). Nothing otherwise. */
export const SubscriptionBanner: React.FC<{ onOpen?: () => void }> = ({ onOpen }) => {
  const [sub, setSub] = useState<Subscription | null>(null);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    getSubscription().then(setSub).catch(() => undefined);
  }, []);
  if (!sub || hidden || sub.legacy) return null;

  let text = '';
  let tone = 'amber';
  if (sub.status === 'ReadOnly') {
    text = 'اشتراک تمام شده است؛ سازمان فقط‌خواندنی است. برای ادامه پلن را تمدید کنید.';
    tone = 'red';
  } else if (sub.status === 'Grace') {
    text = 'اشتراک تمام شده و در مهلت تمدید هستید؛ پس از آن سازمان فقط‌خواندنی می‌شود.';
  } else if (sub.daysLeft !== null && sub.daysLeft <= SOON_DAYS) {
    text = `${sub.isTrial ? 'دوره‌ی آزمایشی' : 'اشتراک'} ${toPersianDigits(sub.daysLeft)} روز دیگر تمام می‌شود.`;
  }
  if (!text) return null;
  const color = tone === 'red'
    ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200';
  return (
    <div className={`mb-4 px-4 py-2.5 rounded-2xl border text-xs font-bold flex flex-wrap items-center gap-3 ${color}`} role="status">
      <span>{text}</span>
      {onOpen && <button type="button" onClick={onOpen} className="underline">مشاهده‌ی پلن‌ها</button>}
      <button type="button" onClick={() => setHidden(true)} className="ms-auto opacity-70" aria-label="بستن">×</button>
    </div>
  );
};
