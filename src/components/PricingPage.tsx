import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Minus, Sparkles, Headset, Loader2, ShieldCheck, Users, HardDrive } from 'lucide-react';
import { IfaPageBlobs } from './brand/IfaLoginArt';
import { useBranding } from '../utils/branding';
import { toPersianDigits } from '../utils/helpers';
import { getPublicPlans, PLAN_FEATURE_TITLES, type PlanInfo, type PublicPlans } from '../services/plansApi';

const money = (v: number) => (v === 0 ? 'رایگان' : toPersianDigits(v.toLocaleString('en-US')));
const limit = (v: number | null, unit: string) => (v === null ? 'نامحدود' : `${toPersianDigits(v.toLocaleString('en-US'))} ${unit}`);

/** Whether the sign-in page should offer the plans page (only where the host sells plans). */
export function usePlansAvailable(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    getPublicPlans().then((p) => alive && setOn(p.plans.length > 0)).catch(() => undefined);
    return () => { alive = false; };
  }, []);
  return on;
}

/**
 * «پلن‌ها و خرید»: a page before signing in that compares the plans and says how to buy. Online purchase starts after an
 * organization exists (its administrator signs in and orders), so for now the page ends with how to reach us.
 */
export const PricingPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const brand = useBranding();
  const [data, setData] = useState<PublicPlans | null>(null);
  const [failed, setFailed] = useState(false);
  const [yearly, setYearly] = useState(false);

  useEffect(() => {
    getPublicPlans().then(setData).catch(() => setFailed(true));
  }, []);

  const plans = [...(data?.plans ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const featured = plans.length >= 3 ? plans[Math.floor(plans.length / 2)].code : plans[0]?.code;
  const features = Object.keys(PLAN_FEATURE_TITLES);
  const price = (p: PlanInfo) => (yearly ? Math.round(p.yearlyPrice / 12) : p.monthlyPrice);

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto" dir="rtl" data-testid="pricing-page">
      <IfaPageBlobs />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-10">
        <header className="flex items-center justify-between gap-3">
          <img src={brand.logo} alt="لوگو" style={{ visibility: brand.ready ? 'visible' : 'hidden' }} className="h-12 sm:h-14 w-auto max-w-[12rem] object-contain mix-blend-multiply" />
          <button type="button" onClick={onBack}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/90 border border-slate-200 text-sm font-bold text-slate-700 hover:bg-white shadow-sm cursor-pointer">
            <ArrowRight className="w-4 h-4" />بازگشت به ورود
          </button>
        </header>

        <section className="text-center mt-8 sm:mt-12">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold" style={{ background: 'var(--ifa-yellow)', color: 'var(--ifa-charcoal)' }}>
            <Sparkles className="w-3.5 h-3.5" />پلن‌ها و تعرفه‌ها
          </span>
          <h1 className="mt-4 text-3xl sm:text-4xl font-black tracking-tight" style={{ color: 'var(--ifa-charcoal)' }}>پلن مناسب سازمان خود را انتخاب کنید</h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
            از تیم‌های کوچک تا سازمان‌های بزرگ؛ هر پلن همه‌ی ابزار مدیریت وظایف را دارد و قابلیت‌های سازمانی با پلن‌های بالاتر اضافه می‌شود.
          </p>
          <div className="mt-6 inline-flex p-1 rounded-2xl bg-white/90 border border-slate-200 shadow-sm" role="group" aria-label="دوره‌ی پرداخت">
            {[{ y: false, t: 'ماهانه' }, { y: true, t: 'سالانه' }].map((o) => (
              <button key={o.t} type="button" aria-pressed={yearly === o.y} onClick={() => setYearly(o.y)}
                className="px-5 h-9 rounded-xl text-sm font-bold cursor-pointer transition-colors"
                style={yearly === o.y ? { background: 'var(--ifa-charcoal)', color: '#fff' } : { color: 'var(--ifa-charcoal)' }}>
                {o.t}
              </button>
            ))}
          </div>
          {yearly && <p className="mt-2 text-xs font-bold text-emerald-700">پرداخت سالانه ارزان‌تر از ۱۲ ماه پرداخت ماهانه است.</p>}
        </section>

        {!data && !failed && <div className="mt-16 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-slate-400" /></div>}
        {failed && <p className="mt-12 text-center text-sm text-rose-600">اطلاعات پلن‌ها خوانده نشد. کمی بعد دوباره تلاش کنید.</p>}

        {data && (
          <>
            <section className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {plans.map((p) => {
                const hot = p.code === featured;
                return (
                  <article key={p.id} className={`relative flex flex-col rounded-3xl p-6 bg-white border ${hot ? 'border-2 shadow-[0_24px_60px_-24px_rgba(54,54,54,0.35)] md:-translate-y-3' : 'border-slate-200 shadow-sm'}`}
                    style={hot ? { borderColor: 'var(--ifa-yellow)' } : undefined}>
                    {hot && <span className="absolute -top-3 right-6 px-3 py-1 rounded-full text-[11px] font-black" style={{ background: 'var(--ifa-yellow)', color: 'var(--ifa-charcoal)' }}>پیشنهاد ما</span>}
                    <h2 className="text-xl font-black" style={{ color: 'var(--ifa-charcoal)' }}>{p.name}</h2>
                    {p.description && <p className="mt-1.5 text-xs text-slate-500 leading-relaxed min-h-[2.5rem]">{p.description}</p>}
                    <div className="mt-5 flex items-baseline gap-1.5">
                      <span className="text-3xl font-black tabular-nums" style={{ color: 'var(--ifa-charcoal)' }}>{money(price(p))}</span>
                      <span className="text-xs font-bold text-slate-500">تومان / ماه</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{yearly ? `سالانه ${money(p.yearlyPrice)} تومان` : 'قیمت‌ها بدون مالیات است'}</p>
                    <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                      <li className="flex items-center gap-2"><Users className="w-4 h-4 text-slate-400 shrink-0" />{limit(p.maxUsers, 'کاربر')}</li>
                      <li className="flex items-center gap-2"><HardDrive className="w-4 h-4 text-slate-400 shrink-0" />{limit(p.maxStorageMb === null ? null : Math.round(p.maxStorageMb / 1024), 'گیگابایت فضا')}</li>
                      {p.features.slice(0, 5).map((f) => (
                        <li key={f} className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600 shrink-0" />{PLAN_FEATURE_TITLES[f] ?? f}</li>
                      ))}
                      {p.features.length > 5 && <li className="text-xs text-slate-400 ps-6">و {toPersianDigits(p.features.length - 5)} قابلیت دیگر</li>}
                      {p.features.length === 0 && <li className="text-xs text-slate-400 ps-6">ابزارهای پایه‌ی مدیریت وظایف</li>}
                    </ul>
                  </article>
                );
              })}
            </section>

            <section className="mt-12 rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
              <h2 className="px-6 pt-5 pb-3 text-lg font-black" style={{ color: 'var(--ifa-charcoal)' }}>مقایسه‌ی قابلیت‌ها</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[32rem]">
                  <thead>
                    <tr className="border-y border-slate-100 bg-slate-50 text-slate-600">
                      <th className="text-right font-bold px-6 py-3">قابلیت</th>
                      {plans.map((p) => <th key={p.id} className="font-bold px-3 py-3">{p.name}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {features.map((f) => (
                      <tr key={f} className="border-b border-slate-100 last:border-0">
                        <td className="px-6 py-2.5 text-slate-700">{PLAN_FEATURE_TITLES[f]}</td>
                        {plans.map((p) => (
                          <td key={p.id} className="px-3 py-2.5 text-center">
                            {p.features.includes(f) ? <Check className="w-4 h-4 text-emerald-600 inline" aria-label="دارد" /> : <Minus className="w-4 h-4 text-slate-300 inline" aria-label="ندارد" />}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-3xl p-6 text-white" style={{ background: 'var(--ifa-charcoal)' }}>
                <h2 className="flex items-center gap-2 text-lg font-black"><Headset className="w-5 h-5" style={{ color: 'var(--ifa-yellow)' }} />چطور خرید کنیم؟</h2>
                <ol className="mt-4 space-y-3 text-sm leading-relaxed text-slate-200 list-decimal ps-5">
                  <li>با ما تماس بگیرید و پلن مورد نظر را بگویید؛ دوره‌ی آزمایشی ۱۴ روزه رایگان است.</li>
                  <li>سازمان شما در سامانه ساخته می‌شود و مدیر سازمان نام کاربری و رمز می‌گیرد.</li>
                  <li>مدیر وارد می‌شود و از بخش «اشتراک و پلن» سفارش می‌دهد و پرداخت می‌کند؛ پلن بلافاصله فعال و فاکتور صادر می‌شود.</li>
                </ol>
                <div className="mt-5 rounded-2xl bg-white/10 px-4 py-3 text-sm font-bold whitespace-pre-line">
                  {data.contact ?? 'برای خرید یا دریافت دوره‌ی آزمایشی با ما هماهنگ کنید.'}
                </div>
              </div>
              <div className="rounded-3xl p-6 bg-white border border-slate-200 shadow-sm">
                <h2 className="flex items-center gap-2 text-lg font-black" style={{ color: 'var(--ifa-charcoal)' }}><ShieldCheck className="w-5 h-5 text-emerald-600" />اطمینان از ادامه‌ی کار</h2>
                <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600">
                  <li>مالیات بر ارزش افزوده ({toPersianDigits(data.taxPercent)}٪) روی فاکتور جدا نوشته می‌شود.</li>
                  <li>پس از پایان اشتراک، ۷ روز مهلت تمدید دارید و کار شما متوقف نمی‌شود.</li>
                  <li>بعد از مهلت، سازمان فقط‌خواندنی می‌شود؛ اطلاعات شما هیچ‌وقت پاک نمی‌شود.</li>
                  <li>هر زمان می‌توانید پلن را عوض کنید؛ باقی‌مانده‌ی پلن قبلی از مبلغ جدید کم می‌شود.</li>
                </ul>
              </div>
            </section>
          </>
        )}
        <p className="mt-10 text-center text-[11px] text-slate-400">{brand.name}</p>
      </div>
    </div>
  );
};
