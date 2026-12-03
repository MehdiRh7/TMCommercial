import React, { useEffect } from 'react';
import { GitBranch } from 'lucide-react';
import { PREVIEW_BRANCH, PREVIEW_ENABLED, PREVIEW_HIGHLIGHT } from './previewConfig';

/** «جدید · نمایشی» badge, shown only while PREVIEW_HIGHLIGHT is on. */
export const NewBadge: React.FC<{ className?: string }> = ({ className = '' }) =>
  PREVIEW_HIGHLIGHT ? (
    <span className={`inline-flex items-center gap-1 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-extrabold text-white ${className}`}>
      جدید · نمایشی
    </span>
  ) : null;

/** Wraps a new section so it stands out (orange dashed frame + badge). Without PREVIEW_HIGHLIGHT it renders its children as they are. */
export const NewFeatureFrame: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  if (!PREVIEW_HIGHLIGHT) return <>{children}</>;
  return (
    <section className="relative rounded-3xl border-2 border-dashed border-orange-400 bg-orange-50/40 p-3 dark:border-orange-500/70 dark:bg-orange-950/10" aria-label={`${title} (جدید - نمایشی)`}>
      <span className="absolute -top-3 right-5 inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-3 py-1 text-xs font-extrabold text-white shadow">
        جدید · نمایشی — {title}
      </span>
      <div className="pt-2">{children}</div>
    </section>
  );
};

/** Fixed bar at the bottom of every page: the branch this build comes from. */
export const PreviewBranchBar: React.FC = () => {
  const on = PREVIEW_ENABLED && PREVIEW_HIGHLIGHT;
  useEffect(() => {
    if (!on) return;
    const previous = document.body.style.paddingBottom;
    document.body.style.paddingBottom = '2.25rem';
    return () => { document.body.style.paddingBottom = previous; };
  }, [on]);
  if (!on) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-[100] flex h-9 items-center justify-center gap-3 bg-orange-600 px-3 text-xs font-bold text-white shadow-[0_-2px_8px_rgba(0,0,0,0.2)]" dir="rtl">
      <span>نسخهٔ پیش‌نمایش — داده‌ها نمایشی‌اند و ذخیره نمی‌شوند</span>
      <span className="inline-flex items-center gap-1.5 rounded-md bg-black/25 px-2 py-0.5" dir="ltr">
        <GitBranch className="h-3.5 w-3.5" /> {PREVIEW_BRANCH}
      </span>
    </div>
  );
};
