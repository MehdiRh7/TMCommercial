import React, { useEffect, useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { AdminCard, Notice, Pagination, PrimaryButton, SearchBox, inputClass } from '../admin/AdminUi';
import { toPersianDigits as fa } from '../../utils/helpers';
import { userErrorMessage } from '../../utils/errorMessages';
import { formatISOToJalaliDateTime } from '../../utils/jalali';
import { listAuditFeed, type AuditFeedEntry, type AuditFeedFilters, type AuditFeedPage } from '../../services/insightsApi';
import type { User } from '../../types';

/** The server writes a change as «before -> after»; anything else is shown as it is. */
function splitChange(details: string | null): { before: string; after: string } | null {
  const at = details?.indexOf(' -> ') ?? -1;
  return details && at > 0 ? { before: details.slice(0, at), after: details.slice(at + 4) } : null;
}

const csvCell = (v: string) => `"${v.replace(/"/g, '""')}"`;

/** «رد پای تغییرات»: who changed what and when, from the audit log (for whoever may read it). */
export const AuditTrailView: React.FC<{ people: User[] }> = ({ people }) => {
  const [search, setSearch] = useState('');
  const [typed, setTyped] = useState('');
  const [userId, setUserId] = useState('');
  const [allEvents, setAllEvents] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [data, setData] = useState<AuditFeedPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Searching waits for a pause in typing.
  useEffect(() => {
    const t = window.setTimeout(() => { setSearch(typed); setPage(1); }, 350);
    return () => window.clearTimeout(t);
  }, [typed]);

  const filters = (p: number, size: number): AuditFeedFilters => ({ page: p, pageSize: size, search, userId, allEvents, newestFirst: true });

  useEffect(() => {
    let cancelled = false;
    setError(null);
    listAuditFeed(filters(page, pageSize))
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(userErrorMessage(e, 'رد پای تغییرات بارگذاری نشد.')); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, search, userId, allEvents]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      // Every matching entry, a hundred at a time, up to a thousand.
      const rows: AuditFeedEntry[] = [];
      for (let p = 1; p <= 10; p++) {
        const chunk = await listAuditFeed(filters(p, 100));
        rows.push(...chunk.items);
        if (p >= chunk.totalPages) break;
      }
      const lines = ['زمان,کاربر,عملیات,فعالیت,جزئیات,IP', ...rows.map((a) => [formatISOToJalaliDateTime(a.occurredAtUtc), a.userName || '', a.action, a.taskTitle || '', a.details || '', a.ipAddress || ''].map(csvCell).join(','))];
      const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url; link.download = 'audit-trail.csv'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(userErrorMessage(e, 'خروجی ساخته نشد.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="w-full space-y-4" dir="rtl">
      <AdminCard className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">رد پای تغییرات</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">چه کسی، چه چیزی را و چه زمانی تغییر داد؛ از گزارش رویدادهای سامانه.</p>
          </div>
          <PrimaryButton onClick={exportCsv} disabled={exporting || !data?.totalCount}><Download className="ml-1 inline h-4 w-4" /> {exporting ? 'در حال ساخت…' : `خروجی CSV${data ? ` (${fa(Math.min(data.totalCount, 1000))} مورد)` : ''}`}</PrimaryButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[14rem] flex-1"><SearchBox value={typed} onChange={setTyped} placeholder="جستجو در عملیات و جزئیات…" /></div>
          <select className={inputClass} style={{ width: '12rem' }} value={userId} onChange={(e) => { setUserId(e.target.value); setPage(1); }} aria-label="کاربر">
            <option value="">همهٔ کاربران</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name || p.username}</option>)}
          </select>
          <select className={inputClass} style={{ width: '12rem' }} value={allEvents ? 'all' : 'tasks'} onChange={(e) => { setAllEvents(e.target.value === 'all'); setPage(1); }} aria-label="نوع رویداد">
            <option value="tasks">فقط تغییر فعالیت‌ها</option>
            <option value="all">همهٔ رویدادها</option>
          </select>
        </div>
        {error && <Notice type="error" onClose={() => setError(null)}>{error}</Notice>}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 text-right text-xs text-slate-500 dark:border-slate-800">
              <th className="py-2 font-bold">زمان</th><th className="font-bold">کاربر</th><th className="font-bold">عملیات</th><th className="font-bold">فعالیت</th><th className="font-bold">تغییر</th><th className="font-bold">IP</th>
            </tr></thead>
            <tbody>
              {(data?.items || []).map((a) => {
                const change = splitChange(a.details);
                return (
                  <tr key={a.id} className="border-b border-slate-100 align-top dark:border-slate-800/70">
                    <td className="whitespace-nowrap py-2.5 text-xs text-slate-500">{formatISOToJalaliDateTime(a.occurredAtUtc)}</td>
                    <td className="py-2.5 font-semibold text-slate-800 dark:text-slate-100">{a.userName || '—'}</td>
                    <td className="py-2.5"><span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">{a.action}</span></td>
                    <td className="py-2.5 text-slate-700 dark:text-slate-200">{a.taskTitle || (a.entityName ? <span className="text-xs text-slate-400">{a.entityName}</span> : '—')}</td>
                    <td className="py-2.5 text-xs">
                      {change ? (
                        <>
                          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700 line-through dark:bg-rose-950/40">{change.before}</span>
                          <ArrowLeft className="mx-1 inline h-3 w-3 text-slate-400" />
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950/40">{change.after}</span>
                        </>
                      ) : <span className="text-slate-600 dark:text-slate-300">{a.details || ''}</span>}
                    </td>
                    <td className="py-2.5 font-mono text-[11px] text-slate-500" dir="ltr">{a.ipAddress || ''}</td>
                  </tr>
                );
              })}
              {data && data.items.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-slate-500">موردی با این فیلترها یافت نشد.</td></tr>}
              {!data && !error && <tr><td colSpan={6} className="py-10 text-center text-slate-500">در حال بارگذاری…</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} total={data?.totalCount || 0} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} />
      </AdminCard>
    </div>
  );
};
