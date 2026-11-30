import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Columns side by side in a row that slides sideways instead of wrapping under each other: each child gets a fixed
 * share of the width (one on a phone, two, then four), the row snaps to a column, and arrows - shown only when there
 * is more than fits - move it by about a screenful. The scroll bar and a swipe work too.
 */
export const ColumnSlider: React.FC<{ children: React.ReactNode; label: string }> = ({ children, label }) => {
  const row = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  // The row is right-to-left: «next» (more columns) is towards the left, where scrollLeft goes negative.
  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft);
    setCanPrev(pos > 4);
    setCanNext(max - pos > 4);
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

  const arrow = 'absolute top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md text-slate-600 dark:text-slate-200 hover:text-indigo-700 flex items-center justify-center cursor-pointer';
  return (
    <div className="relative" role="region" aria-label={label}>
      <div
        ref={row}
        onScroll={measure}
        className="flex items-start gap-4 overflow-x-auto snap-x snap-mandatory pb-3 scroll-smooth [scrollbar-width:thin]"
      >
        {React.Children.map(children, (child) => (
          <div className="snap-start shrink-0 w-[88%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)] min-w-0">{child}</div>
        ))}
      </div>
      {canPrev && (
        <button type="button" onClick={() => slide(false)} className={`${arrow} right-1`} aria-label="ستون‌های قبلی"><ChevronRight className="w-5 h-5" /></button>
      )}
      {canNext && (
        <button type="button" onClick={() => slide(true)} className={`${arrow} left-1`} aria-label="ستون‌های بعدی"><ChevronLeft className="w-5 h-5" /></button>
      )}
    </div>
  );
};
