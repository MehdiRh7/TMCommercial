// PREVIEW ONLY - demo screens with sample data (no backend). Everything of this preview lives in src/preview/.
// Turn the whole preview off with PREVIEW_ENABLED; keep it but make it look like the normal app with PREVIEW_HIGHLIGHT.
export const PREVIEW_ENABLED = true;
/** Orange dashed frames, «جدید · نمایشی» badges and the branch bar. Set to false after the sections are approved. */
export const PREVIEW_HIGHLIGHT = true;
/** The git branch this preview is built from (shown in the bar at the bottom of the page). */
export const PREVIEW_BRANCH = 'claude/pensive-edison-g9qnml';

export type PreviewTab = 'pv_dashboard' | 'pv_audit' | 'pv_escalation' | 'pv_gantt' | 'pv_okr' | 'pv_performance' | 'pv_extension' | 'pv_pool' | 'pv_capacity';

export const isPreviewTab = (tab: string): tab is PreviewTab => tab.startsWith('pv_');

export const PREVIEW_PAGE_TITLES: Record<PreviewTab, string> = {
  pv_dashboard: 'داشبورد اجرایی',
  pv_audit: 'رد پای تغییرات',
  pv_escalation: 'قوانین ارتقای خودکار',
  pv_gantt: 'نمای زمانی (Gantt)',
  pv_okr: 'اهداف و نتایج کلیدی (OKR)',
  pv_performance: 'گزارش عملکرد',
  pv_extension: 'درخواست مهلت بیشتر',
  pv_pool: 'استخر فعالیت‌ها',
  pv_capacity: 'ظرفیت زیرمجموعه‌ها',
};
