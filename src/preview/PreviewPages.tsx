import React from 'react';
import type { PreviewTab } from './previewConfig';
import { ExecutiveDashboard } from './ExecutiveDashboard';
import { AuditTrail } from './AuditTrail';
import { EscalationRules } from './EscalationRules';
import { GanttView } from './GanttView';
import { OkrView } from './OkrView';
import { PerformanceReport } from './PerformanceReport';

export const PreviewPage: React.FC<{ tab: PreviewTab }> = ({ tab }) => {
  switch (tab) {
    case 'pv_dashboard': return <ExecutiveDashboard />;
    case 'pv_audit': return <AuditTrail />;
    case 'pv_escalation': return <EscalationRules />;
    case 'pv_gantt': return <GanttView />;
    case 'pv_okr': return <OkrView />;
    case 'pv_performance': return <PerformanceReport />;
  }
};
