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

export type KeyResult = { text: string; from: number; to: number; now: number; unit: string; tasks: number; done: number };
export type Objective = { id: number; title: string; owner: string; unit: string; krs: KeyResult[] };
export const OKRS: Objective[] = [
  { id: 1, title: 'افزایش رضایت مشتریان در سال ۱۴۰۵', owner: 'مدیر بازرگانی', unit: 'بازرگانی', krs: [
    { text: 'کاهش میانگین زمان پاسخ‌گویی', from: 48, to: 12, now: 22, unit: 'ساعت', tasks: 14, done: 9 },
    { text: 'رسیدن امتیاز رضایت به ۴.۵', from: 3.6, to: 4.5, now: 4.1, unit: 'از ۵', tasks: 8, done: 5 },
    { text: 'راه‌اندازی پورتال پیگیری سفارش', from: 0, to: 100, now: 55, unit: '٪', tasks: 20, done: 11 } ] },
  { id: 2, title: 'دیجیتال‌سازی فرایندهای مالی', owner: 'مدیر مالی', unit: 'مالی و بودجه', krs: [
    { text: 'حذف کامل فرم‌های کاغذی تأیید هزینه', from: 0, to: 100, now: 80, unit: '٪', tasks: 12, done: 10 },
    { text: 'کاهش زمان بستن حساب ماهانه', from: 9, to: 4, now: 7, unit: 'روز', tasks: 9, done: 3 } ] },
  { id: 3, title: 'ارتقای مهارت و ماندگاری نیروی انسانی', owner: 'مدیر منابع انسانی', unit: 'منابع انسانی', krs: [
    { text: 'برگزاری دوره‌های آموزشی', from: 0, to: 24, now: 15, unit: 'دوره', tasks: 24, done: 15 },
    { text: 'کاهش ترک خدمت داوطلبانه', from: 14, to: 8, now: 11, unit: '٪', tasks: 6, done: 2 } ] },
];

export const PEOPLE_PERF = [
  { name: 'سارا محمدی', unit: 'فناوری اطلاعات', done: 41, onTime: 96, avgDays: 2.1, returned: 4, load: 82 },
  { name: 'علی رضایی', unit: 'فناوری اطلاعات', done: 36, onTime: 92, avgDays: 2.8, returned: 6, load: 90 },
  { name: 'مهدی کریمی', unit: 'مالی و بودجه', done: 29, onTime: 83, avgDays: 3.9, returned: 12, load: 95 },
  { name: 'نگار احمدی', unit: 'منابع انسانی', done: 33, onTime: 89, avgDays: 3.1, returned: 8, load: 70 },
  { name: 'حمید صالحی', unit: 'بازرگانی', done: 24, onTime: 71, avgDays: 5.2, returned: 18, load: 98 },
  { name: 'رضا نوری', unit: 'تولید', done: 27, onTime: 78, avgDays: 4.4, returned: 15, load: 86 },
];
export const UNITS_PERF = [
  { name: 'فناوری اطلاعات', done: 120, onTime: 91, avgDays: 2.6, returned: 5 },
  { name: 'مالی و بودجه', done: 88, onTime: 84, avgDays: 3.6, returned: 10 },
  { name: 'منابع انسانی', done: 74, onTime: 88, avgDays: 3.2, returned: 8 },
  { name: 'بازرگانی', done: 96, onTime: 72, avgDays: 5.0, returned: 17 },
  { name: 'حقوقی', done: 41, onTime: 95, avgDays: 2.9, returned: 3 },
  { name: 'تولید', done: 133, onTime: 79, avgDays: 4.3, returned: 14 },
];

export type ExtReq = { id: number; task: string; by: string; creator: string; oldDue: Date; newDue: Date; reason: string; at: Date; status: 'pending' | 'approved' | 'rejected'; note?: string };
export const EXT_REQS: ExtReq[] = [
  { id: 1, task: 'تهیه گزارش بودجه سه‌ماههٔ چهارم', by: 'سارا محمدی', creator: 'مدیر مالی', oldDue: daysAgo(-2), newDue: daysAgo(-7), reason: 'منتظر دریافت اطلاعات هزینه از واحد تولید هستم؛ تا امروز ارسال نشده.', at: daysAgo(0.3), status: 'pending' },
  { id: 2, task: 'بازبینی قرارداد پیمانکار', by: 'سارا محمدی', creator: 'مدیر حقوقی', oldDue: daysAgo(-1), newDue: daysAgo(-4), reason: 'پیمانکار پیش‌نویس اصلاحی را دیر فرستاد.', at: daysAgo(1.1), status: 'pending' },
  { id: 3, task: 'آموزش کاربران سامانهٔ انبار', by: 'علی رضایی', creator: 'سارا محمدی', oldDue: daysAgo(3), newDue: daysAgo(-2), reason: 'سالن آموزش تا هفتهٔ آینده رزرو است.', at: daysAgo(4), status: 'approved', note: 'مشکلی نیست، هماهنگ شد.' },
  { id: 4, task: 'مستندسازی فرایند خرید', by: 'مهدی کریمی', creator: 'علی رضایی', oldDue: daysAgo(6), newDue: daysAgo(-10), reason: 'حجم کار جاری زیاد است.', at: daysAgo(7), status: 'rejected', note: 'مهلت به خاطر ممیزی قابل تمدید نیست.' },
];

export type PoolTask = { id: number; title: string; type: string; priority: 'بالا' | 'متوسط' | 'پایین'; hours: number; due: Date; unit: string; by: string; note: string };
export const POOL: PoolTask[] = [
  { id: 1, title: 'بررسی و پاسخ به شکایات مشتریان هفتهٔ جاری', type: 'پشتیبانی', priority: 'بالا', hours: 6, due: daysAgo(-3), unit: 'بازرگانی', by: 'مدیر بازرگانی', note: 'هر کدام از کارشناسان که ظرفیت دارد بردارد.' },
  { id: 2, title: 'تطبیق صورت‌حساب‌های بانکی آذر', type: 'مالی', priority: 'متوسط', hours: 10, due: daysAgo(-8), unit: 'مالی و بودجه', by: 'مدیر مالی', note: '' },
  { id: 3, title: 'به‌روزرسانی مستندات راهنمای کاربر', type: 'مستندسازی', priority: 'پایین', hours: 8, due: daysAgo(-14), unit: 'فناوری اطلاعات', by: 'علی رضایی', note: 'مناسب زمان‌های بی‌کاری.' },
  { id: 4, title: 'مصاحبهٔ اولیه با سه متقاضی استخدام', type: 'منابع انسانی', priority: 'متوسط', hours: 4, due: daysAgo(-5), unit: 'منابع انسانی', by: 'نگار احمدی', note: '' },
  { id: 5, title: 'بررسی گزارش خطاهای شبکه', type: 'فنی', priority: 'بالا', hours: 3, due: daysAgo(-1), unit: 'فناوری اطلاعات', by: 'علی رضایی', note: 'فوری؛ اولین نفر بردارد.' },
];

export type Subordinate = { name: string; post: string; open: number; remainingH: number; capacityH: number; level: 'مستقیم' | 'غیرمستقیم'; overdue: number };
export const SUBORDINATES: Subordinate[] = [
  { name: 'سارا محمدی', post: 'کارشناس ارشد فناوری', open: 7, remainingH: 22, capacityH: 40, level: 'مستقیم', overdue: 0 },
  { name: 'علی رضایی', post: 'سرپرست شبکه', open: 11, remainingH: 38, capacityH: 40, level: 'مستقیم', overdue: 2 },
  { name: 'مهدی کریمی', post: 'کارشناس زیرساخت', open: 4, remainingH: 12, capacityH: 40, level: 'مستقیم', overdue: 0 },
  { name: 'نگار احمدی', post: 'طراح رابط کاربری', open: 9, remainingH: 31, capacityH: 32, level: 'غیرمستقیم', overdue: 1 },
  { name: 'رضا نوری', post: 'کارشناس پشتیبانی', open: 13, remainingH: 47, capacityH: 40, level: 'غیرمستقیم', overdue: 4 },
  { name: 'پریسا حسینی', post: 'کارشناس آزمون', open: 5, remainingH: 16, capacityH: 40, level: 'غیرمستقیم', overdue: 0 },
];
