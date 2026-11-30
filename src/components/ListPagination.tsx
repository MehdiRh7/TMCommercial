import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toPersianDigits } from '../utils/helpers';

export const PAGE_SIZES = [10, 25, 50, 100] as const;

/** The page numbers to show: the first, the last and a few around the current one, with «…» where some are left out. */
function pageItems(current: number, count: number): (number | 'gap')[] {
  const wanted = new Set([1, count, current - 1, current, current + 1]);
  const pages = [...wanted].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b);
  const items: (number | 'gap')[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) items.push('gap');
    items.push(p);
  });
  return items;
}

/** «نمایش ۱ تا ۲۵ از ۴۳۰»، page numbers with previous / next, and how many rows a page holds. */
export const ListPagination: React.FC<{
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}> = ({ total, page, pageSize, onPage, onPageSize }) => {
  const count = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn = 'min-w-8 h-8 px-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 px-1 py-1 text-xs text-slate-500 dark:text-slate-400" aria-label="صفحه‌بندی فهرست">
      <span>نمایش {toPersianDigits(from)} تا {toPersianDigits(to)} از {toPersianDigits(total)} فعالیت</span>
      <div className="flex items-center gap-1">
        <button type="button" className={`${btn} border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800`} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="صفحه‌ی قبل">
          <ChevronRight className="w-4 h-4 mx-auto" />
        </button>
        {pageItems(page, count).map((item, i) => item === 'gap'
          ? <span key={`gap-${i}`} className="px-1">…</span>
          : (
            <button
              key={item}
              type="button"
              onClick={() => onPage(item)}
              aria-current={item === page ? 'page' : undefined}
              className={`${btn} ${item === page ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            >
              {toPersianDigits(item)}
            </button>
          ))}
        <button type="button" className={`${btn} border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800`} disabled={page >= count} onClick={() => onPage(page + 1)} aria-label="صفحه‌ی بعد">
          <ChevronLeft className="w-4 h-4 mx-auto" />
        </button>
      </div>
      <label className="flex items-center gap-1.5">
        تعداد در هر صفحه
        <select
          value={pageSize}
          onChange={(e) => onPageSize(Number(e.target.value))}
          className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs font-bold text-slate-700 dark:text-slate-200"
        >
          {PAGE_SIZES.map((n) => <option key={n} value={n}>{toPersianDigits(n)}</option>)}
        </select>
      </label>
    </nav>
  );
};
