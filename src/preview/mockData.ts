// Sample data of the preview screens. Dates are relative to today so the pages always look current.
const DAY = 86_400_000;
export const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
export const faDate = (d: Date) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month: 'long', day: 'numeric' }).format(d);
export const faDateTime = (d: Date) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);

export const UNITS = [
  { name: 'فناوری اطلاعات', onTime: 91, overdue: 4, load: 78 },
  { name: 'مالی و بودجه', onTime: 84, overdue: 7, load: 92 },
  { name: 'منابع انسانی', onTime: 88, overdue: 3, load: 64 },
  { name: 'بازرگانی', onTime: 72, overdue: 12, load: 97 },
  { name: 'حقوقی', onTime: 95, overdue: 1, load: 55 },
  { name: 'تولید', onTime: 79, overdue: 9, load: 88 },
];
export const TREND = [74, 77, 76, 81, 79, 84, 86, 87];
export const STUCK_APPROVALS = [
  { title: 'تأیید قرارداد تأمین‌کننده', who: 'مدیر مالی', days: 6 },
  { title: 'بازبینی گزارش ماهانه فروش', who: 'مدیر بازرگانی', days: 4 },
  { title: 'درخواست خرید تجهیزات شبکه', who: 'مدیر فناوری', days: 3 },
  { title: 'تأیید جدول زمان‌بندی هفته ۴۲', who: 'مدیر منابع انسانی', days: 2 },
];
export const AT_RISK = [
  { name: 'استقرار سامانه انبار', progress: 46, delay: 9 },
  { name: 'بازطراحی فرایند خرید', progress: 62, delay: 5 },
  { name: 'ارزیابی عملکرد سالانه', progress: 80, delay: 2 },
];

export type AuditEntry = {
  id: number; at: Date; user: string; role: string; entity: 'فعالیت' | 'پروژه' | 'دسترسی' | 'تأیید' | 'تنظیمات';
  action: string; target: string; field?: string; before?: string; after?: string; ip: string;
};
const USERS: [string, string][] = [['علی رضایی', 'مدیر پروژه'], ['سارا محمدی', 'کارشناس'], ['مهدی کریمی', 'مدیر مالی'], ['نگار احمدی', 'مدیر منابع انسانی'], ['حمید صالحی', 'مدیر سیستم']];
const TEMPLATES: Omit<AuditEntry, 'id' | 'at' | 'user' | 'role' | 'ip'>[] = [
  { entity: 'فعالیت', action: 'تغییر مهلت', target: 'تهیه گزارش بودجه', field: 'مهلت', before: '۱۴ آذر', after: '۲۱ آذر' },
  { entity: 'فعالیت', action: 'تغییر مسئول', target: 'بررسی قرارداد پیمانکار', field: 'مسئول', before: 'سارا محمدی', after: 'علی رضایی' },
  { entity: 'فعالیت', action: 'تغییر وضعیت', target: 'نصب نرم‌افزار حسابداری', field: 'وضعیت', before: 'در حال اجرا', after: 'انجام شد' },
  { entity: 'پروژه', action: 'تغییر اولویت', target: 'استقرار سامانه انبار', field: 'اولویت', before: 'متوسط', after: 'بالا' },
  { entity: 'دسترسی', action: 'افزودن دسترسی', target: 'نگار احمدی', field: 'نقش', before: 'کاربر عادی', after: 'مدیر تیم' },
  { entity: 'دسترسی', action: 'حذف دسترسی', target: 'کاربر مهمان', field: 'دسترسی گزارشات', before: 'دارد', after: 'ندارد' },
  { entity: 'تأیید', action: 'رد درخواست', target: 'درخواست خرید تجهیزات', field: 'نتیجه', before: 'در انتظار', after: 'رد شد (بودجه ناکافی)' },
  { entity: 'تأیید', action: 'تأیید درخواست', target: 'مرخصی استحقاقی', field: 'نتیجه', before: 'در انتظار', after: 'تأیید شد' },
  { entity: 'تنظیمات', action: 'تغییر زنجیرهٔ تأیید', target: 'بازبینی فعالیت', field: 'مراحل', before: 'مدیر مستقیم', after: 'مدیر مستقیم ← مدیر بالاتر' },
  { entity: 'فعالیت', action: 'حذف فعالیت', target: 'پیش‌نویس نامهٔ اداری', field: 'وضعیت', before: 'فعال', after: 'حذف‌شده' },
];
export const AUDIT: AuditEntry[] = Array.from({ length: 64 }, (_, i) => {
  const t = TEMPLATES[(i * 7) % TEMPLATES.length];
  const [user, role] = USERS[(i * 3) % USERS.length];
  return { ...t, id: 5000 - i, at: new Date(Date.now() - (i * 3.1 + 0.4) * 3_600_000), user, role, ip: `10.20.${(i * 5) % 40}.${(i * 13) % 250}` };
});

export type EscRule = { id: number; name: string; when: string; after: string; then: string; scope: string; on: boolean; fired: number };
export const ESC_RULES: EscRule[] = [
  { id: 1, name: 'تأیید معطل‌مانده', when: 'مدت ماندن در کارتابل تأیید', after: '۲ روز کاری', then: 'اعلان به مدیر مافوق تأییدکننده', scope: 'همهٔ زنجیره‌های تأیید', on: true, fired: 14 },
  { id: 2, name: 'فعالیت معوق بحرانی', when: 'گذشتن از مهلت (اولویت بالا)', after: '۱ روز', then: 'اعلان به مدیر مستقیم مسئول', scope: 'همهٔ واحدها', on: true, fired: 9 },
  { id: 3, name: 'نقض SLA', when: 'نزدیک شدن به پایان SLA', after: '۸۰٪ زمان مجاز', then: 'اعلان به مسئول و مدیر تیم', scope: 'درخواست‌های پشتیبانی', on: true, fired: 31 },
  { id: 4, name: 'فعالیت بدون پیشرفت', when: 'بدون تغییر وضعیت', after: '۷ روز', then: 'اعلان به مسئول فعالیت', scope: 'پروژه‌های فعال', on: false, fired: 0 },
];
export const ESC_MATCHES = [
  { rule: 'تأیید معطل‌مانده', item: 'تأیید قرارداد تأمین‌کننده', note: '۶ روز در کارتابل مدیر مالی', to: 'معاون مالی' },
  { rule: 'فعالیت معوق بحرانی', item: 'تحویل گزارش حسابرسی', note: '۲ روز از مهلت گذشته', to: 'مدیر مستقیم: حمید صالحی' },
  { rule: 'نقض SLA', item: 'درخواست دسترسی VPN', note: '۸۴٪ زمان مجاز مصرف شده', to: 'مدیر تیم پشتیبانی' },
];

export type GanttTask = { id: string; name: string; owner: string; start: number; dur: number; deps: string[]; group: string };
export const GANTT: GanttTask[] = [
  { id: 'a', group: 'تحلیل', name: 'جمع‌آوری نیازمندی‌ها', owner: 'سارا محمدی', start: 0, dur: 6, deps: [] },
  { id: 'b', group: 'تحلیل', name: 'تأیید نیازمندی‌ها', owner: 'علی رضایی', start: 6, dur: 2, deps: ['a'] },
  { id: 'c', group: 'طراحی', name: 'طراحی ساختار داده', owner: 'مهدی کریمی', start: 8, dur: 7, deps: ['b'] },
  { id: 'd', group: 'طراحی', name: 'طراحی رابط کاربری', owner: 'نگار احمدی', start: 8, dur: 9, deps: ['b'] },
  { id: 'e', group: 'ساخت', name: 'توسعهٔ بک‌اند', owner: 'حمید صالحی', start: 15, dur: 14, deps: ['c'] },
  { id: 'f', group: 'ساخت', name: 'توسعهٔ رابط کاربری', owner: 'نگار احمدی', start: 17, dur: 12, deps: ['d'] },
  { id: 'g', group: 'ساخت', name: 'آماده‌سازی زیرساخت', owner: 'مهدی کریمی', start: 10, dur: 8, deps: ['b'] },
  { id: 'h', group: 'آزمون', name: 'آزمون یکپارچگی', owner: 'سارا محمدی', start: 29, dur: 6, deps: ['e', 'f', 'g'] },
  { id: 'i', group: 'آزمون', name: 'آموزش کاربران', owner: 'علی رضایی', start: 31, dur: 4, deps: ['f'] },
  { id: 'j', group: 'تحویل', name: 'استقرار نهایی', owner: 'حمید صالحی', start: 35, dur: 3, deps: ['h', 'i'] },
];
