import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toPersianDigits } from '../utils/helpers';

/**
 * Columns side by side in a row that slides sideways instead of wrapping under each other: each child gets a fixed
 * share of the width (one on a phone, two, then four) and the row snaps to a column. A bar above the row says which
 * columns are showing («ستون ۱ تا ۴ از ۹») and has clear previous / next buttons - shown only when there are more
 * columns than fit. The scroll bar and a swipe work too.
 */
export const ColumnSlider: React.FC<{ children: React.ReactNode; label: string }> = ({ children, label }) => {
  const row = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [range, setRange] = useState<[number, number]>([1, 1]);
  const total = React.Children.count(children);

  // The row is right-to-left: «next» (more columns) is towards the left, where scrollLeft goes negative.
  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft);
    setCanPrev(pos > 4);
    setCanNext(max - pos > 4);
    // The columns that are (mostly) inside the row.
    const box = el.getBoundingClientRect();
    const showing: number[] = [];
    Array.from(el.children).forEach((child, i) => {
      const r = (child as HTMLElement).getBoundingClientRect();
      const visible = Math.min(r.right, box.right) - Math.max(r.left, box.left);
      if (visible > r.width * 0.5) showing.push(i + 1);
    });
    if (showing.length > 0) setRange([showing[0], showing[showing.length - 1]]);
  }, []);

  useEffect(() => {
    measure();
    const el = row.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, children]);

  const slide = (towardsEnd: boolean) => {
    const el = row.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    const amount = Math.max(el.clientWidth * 0.85, 280);
    el.scrollBy({ left: (towardsEnd ? 1 : -1) * (rtl ? -1 : 1) * amount, behavior: 'smooth' });
  };

  const more = canPrev || canNext;
  const button = 'h-9 px-3 inline-flex items-center gap-1 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 enabled:hover:bg-indigo-600 enabled:hover:border-indigo-600 enabled:hover:text-white';
  return (
    <div role="region" aria-label={label}>
      {more && (
        <div className="flex items-center justify-between gap-3 mb-2 px-1">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {label}: {toPersianDigits(range[0])} تا {toPersianDigits(range[1])} از {toPersianDigits(total)}
          </span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={!canPrev} onClick={() => slide(false)} className={button} aria-label="ستون‌های قبلی"><ChevronRight className="w-4 h-4" /> قبلی</button>
            <button type="button" disabled={!canNext} onClick={() => slide(true)} className={button} aria-label="ستون‌های بعدی">بعدی <ChevronLeft className="w-4 h-4" /></button>
          </div>
        </div>
      )}
      <div
        ref={row}
        onScroll={measure}
        className="flex items-start gap-4 overflow-x-auto snap-x snap-mandatory pb-3 scroll-smooth kanban-horizontal-scroll"
      >
        {React.Children.map(children, (child) => (
          <div className="snap-start shrink-0 w-[88%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)] min-w-0">{child}</div>
        ))}
      </div>
    </div>
  );
};
