import React from 'react';
import { ADMIN_PERMISSIONS } from '../../services/adminApi';
import { PlanOrdersSection } from './PlanOrdersSection';
import { SubscriptionSection } from './SubscriptionSection';

/** The «اشتراک و پلن» page: the organization's plan, orders and invoices; for our seller also every organization's orders. */
export const SubscriptionPage: React.FC<{ can: (permission: string) => boolean }> = ({ can }) => (
  <div className="space-y-6 max-w-6xl mx-auto">
    {can(ADMIN_PERMISSIONS.membershipView) && <SubscriptionSection canManage={can(ADMIN_PERMISSIONS.membershipManage)} />}
    {can(ADMIN_PERMISSIONS.plansManage) && <PlanOrdersSection />}
  </div>
);
