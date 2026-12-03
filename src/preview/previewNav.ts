import type React from 'react';
import { BarChart3, GanttChartSquare, History, BellRing, Target, UserCheck } from 'lucide-react';
import type { PreviewTab } from './previewConfig';

/** Menu entries of the preview (sidebar). */
export const PREVIEW_NAV: { tab: PreviewTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { tab: 'pv_dashboard', label: 'داشبورد اجرایی', icon: BarChart3 },
  { tab: 'pv_gantt', label: 'نمای زمانی (Gantt)', icon: GanttChartSquare },
  { tab: 'pv_audit', label: 'رد پای تغییرات', icon: History },
  { tab: 'pv_escalation', label: 'ارتقای خودکار', icon: BellRing },
  { tab: 'pv_okr', label: 'اهداف و نتایج (OKR)', icon: Target },
  { tab: 'pv_performance', label: 'گزارش عملکرد', icon: UserCheck },
];
