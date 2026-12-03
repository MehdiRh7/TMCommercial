import React, { useState } from 'react';
import { BellRing, Play, Plus } from 'lucide-react';
import { AdminCard, PrimaryButton, SecondaryButton, Toggle } from '../components/admin/AdminUi';
import { toPersianDigits as fa } from '../utils/helpers';
import { NewFeatureFrame } from './PreviewMark';
import { ESC_MATCHES, ESC_RULES, type EscRule } from './mockData';

export const EscalationRules: React.FC = () => {
  const [rules, setRules] = useState<EscRule[]>(ESC_RULES);
  const [showMatches, setShowMatches] = useState(false);
  const toggle = (id: number, on: boolean) => setRules((r) => r.map((x) => (x.id === id ? { ...x, on } : x)));
  const add = () => setRules((r) => [...r, { id: Date.now(), name: 'قانون جدید (نمایشی)', when: 'مدت ماندن در وضعیت «در حال اجرا»', after: '۵ روز', then: 'اعلان به مدیر مستقیم', scope: 'همهٔ واحدها', on: false, fired: 0 }]);
  return (
    <div className="w-full space-y-4" dir="rtl">
      <NewFeatureFrame title="ارتقای خودکار (Escalation)">
        <div className="space-y-4">
          <AdminCard className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><BellRing className="h-6 w-6 text-indigo-600" /> قوانین ارتقای خودکار</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">وقتی کاری معطل یا معوق ماند، سیستم خودش مدیر بالاتر را در ساختار سازمانی آگاه می‌کند؛ بدون پیگیری دستی.</p>
              </div>
              <div className="flex gap-2">
                <SecondaryButton onClick={() => setShowMatches((s) => !s)}><Play className="ml-1 inline h-4 w-4" /> آزمایش روی داده‌های فعلی</SecondaryButton>
                <PrimaryButton onClick={add}><Plus className="ml-1 inline h-4 w-4" /> قانون جدید</PrimaryButton>
              </div>
            </div>
          </AdminCard>
          {showMatches && (
            <AdminCard className="p-5">
              <h3 className="mb-3 text-sm font-extrabold text-slate-800 dark:text-slate-100">اگر قوانین همین حالا اجرا می‌شدند ({fa(ESC_MATCHES.length)} مورد):</h3>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {ESC_MATCHES.map((m) => (
                  <li key={m.item} className="py-2.5 text-sm">
                    <p className="font-semibold text-slate-800 dark:text-slate-100">{m.item} <span className="text-xs font-normal text-slate-500">— {m.note}</span></p>
                    <p className="text-xs text-indigo-700 dark:text-indigo-300">قانون «{m.rule}» ← اعلان به {m.to}</p>
                  </li>
                ))}
              </ul>
            </AdminCard>
          )}
          <div className="grid gap-3 lg:grid-cols-2">
            {rules.map((r) => (
              <AdminCard key={r.id} className={`p-5 ${r.on ? '' : 'opacity-70'}`}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{r.name}</h3>
                  <Toggle checked={r.on} onChange={(v) => toggle(r.id, v)} label={r.on ? 'فعال' : 'غیرفعال'} />
                </div>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">شرط</dt><dd className="font-semibold text-slate-800 dark:text-slate-100">{r.when} ← {r.after}</dd></div>
                  <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">اقدام</dt><dd className="font-semibold text-indigo-700 dark:text-indigo-300">{r.then}</dd></div>
                  <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">دامنه</dt><dd className="text-slate-700 dark:text-slate-300">{r.scope}</dd></div>
                </dl>
                <p className="mt-3 text-xs text-slate-500">{r.fired > 0 ? `این ماه ${fa(r.fired)} بار اجرا شد` : 'هنوز اجرا نشده'}</p>
              </AdminCard>
            ))}
          </div>
        </div>
      </NewFeatureFrame>
    </div>
  );
};
