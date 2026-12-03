import React, { useMemo, useState } from 'react';
import { Download, ArrowLeft } from 'lucide-react';
import { AdminCard, SearchBox, Pagination, PrimaryButton, inputClass } from '../components/admin/AdminUi';
import { toPersianDigits as fa } from '../utils/helpers';
import { NewFeatureFrame } from './PreviewMark';
import { AUDIT, faDateTime } from './mockData';

const ENTITIES = ['همه', 'فعالیت', 'پروژه', 'دسترسی', 'تأیید', 'تنظیمات'] as const;

export const AuditTrail: React.FC = () => {
  const [q, setQ] = useState('');
  const [entity, setEntity] = useState<(typeof ENTITIES)[number]>('همه');
  const [user, setUser] = useState('همه');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const users = useMemo(() => ['همه', ...Array.from(new Set(AUDIT.map((a) => a.user)))], []);
  const rows = useMemo(() => AUDIT.filter((a) =>
    (entity === 'همه' || a.entity === entity) && (user === 'همه' || a.user === user)
    && (!q.trim() || `${a.target} ${a.action} ${a.user} ${a.before} ${a.after}`.includes(q.trim()))), [q, entity, user]);
  const view = rows.slice((page - 1) * size, page * size);

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = ['زمان,کاربر,نقش,نوع,عملیات,مورد,فیلد,قبل,بعد,IP', ...rows.map((a) => [faDateTime(a.at), a.user, a.role, a.entity, a.action, a.target, a.field || '', a.before || '', a.after || '', a.ip].map(esc).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const el = document.createElement('a'); el.href = url; el.download = 'audit-trail.csv'; el.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full space-y-4" dir="rtl">
      <NewFeatureFrame title="رد پای تغییرات (Audit Trail)">
        <AdminCard className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">رد پای تغییرات</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">چه کسی، چه چیزی را، چه زمانی و از چه مقداری به چه مقداری تغییر داد.</p>
            </div>
            <PrimaryButton onClick={exportCsv}><Download className="ml-1 inline h-4 w-4" /> خروجی CSV ({fa(rows.length)} مورد)</PrimaryButton>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="min-w-[14rem] flex-1"><SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="جستجو در مورد، عملیات، کاربر…" /></div>
            <select className={inputClass} style={{ width: "10rem" }} value={entity} onChange={(e) => { setEntity(e.target.value as typeof entity); setPage(1); }} aria-label="نوع">
              {ENTITIES.map((e) => <option key={e}>{e}</option>)}
            </select>
            <select className={inputClass} style={{ width: "11rem" }} value={user} onChange={(e) => { setUser(e.target.value); setPage(1); }} aria-label="کاربر">
              {users.map((e) => <option key={e}>{e}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 text-right text-xs text-slate-500 dark:border-slate-800">
                <th className="py-2 font-bold">زمان</th><th className="font-bold">کاربر</th><th className="font-bold">عملیات</th><th className="font-bold">مورد</th><th className="font-bold">تغییر</th><th className="font-bold">IP</th>
              </tr></thead>
              <tbody>
                {view.map((a) => (
                  <tr key={a.id} className="border-b border-slate-100 align-top dark:border-slate-800/70">
                    <td className="whitespace-nowrap py-2.5 text-xs text-slate-500">{faDateTime(a.at)}</td>
                    <td className="py-2.5"><p className="font-semibold text-slate-800 dark:text-slate-100">{a.user}</p><p className="text-[11px] text-slate-500">{a.role}</p></td>
                    <td className="py-2.5"><span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">{a.entity}</span> <span className="font-semibold">{a.action}</span></td>
                    <td className="py-2.5 text-slate-700 dark:text-slate-200">{a.target}</td>
                    <td className="py-2.5 text-xs">
                      <span className="text-slate-500">{a.field}: </span>
                      <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700 line-through dark:bg-rose-950/40">{a.before}</span>
                      <ArrowLeft className="mx-1 inline h-3 w-3 text-slate-400" />
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950/40">{a.after}</span>
                    </td>
                    <td className="py-2.5 font-mono text-[11px] text-slate-500" dir="ltr">{a.ip}</td>
                  </tr>
                ))}
                {view.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-slate-500">موردی با این فیلترها یافت نشد.</td></tr>}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={size} total={rows.length} onPage={setPage} onPageSize={(s: number) => { setSize(s); setPage(1); }} />
        </AdminCard>
      </NewFeatureFrame>
    </div>
  );
};
