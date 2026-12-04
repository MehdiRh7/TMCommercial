import React, { useCallback, useEffect, useState } from 'react';
import { Target } from 'lucide-react';
import { AdminCard, Field, Notice, PrimaryButton, SecondaryButton, inputClass } from '../admin/AdminUi';
import { JalaliDatePicker } from '../JalaliDatePicker';
import { toPersianDigits as fa } from '../../utils/helpers';
import { userErrorMessage } from '../../utils/errorMessages';
import { showToast } from '../../utils/toast';
import { getIranTodayISO } from '../../utils/jalali';
import { faDay } from '../extensions/ExtensionCard';
import type { Task } from '../../types';
import * as api from '../../services/okrApi';
import type { KeyResult, Objective } from '../../services/okrApi';

const pct = (v: number | null) => (v === null ? '—' : `${fa(Math.round(v * 100))}٪`);

/** Green when on pace with the period, amber a little behind, red far behind. */
function pace(o: Objective): { text: string; cls: string } {
  if (o.progress === null) return { text: 'بدون اندازه‌گیری', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' };
  const gap = o.expectedProgress - o.progress;
  if (gap <= 0.1) return { text: 'در مسیر', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200' };
  if (gap <= 0.3) return { text: 'کمی عقب', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200' };
  return { text: 'عقب از برنامه', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200' };
}

const Bar: React.FC<{ value: number | null; mark?: number }> = ({ value, mark }) => (
  <div className="relative h-2 rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar" aria-valuenow={Math.round((value ?? 0) * 100)} aria-valuemin={0} aria-valuemax={100}>
    <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${Math.round((value ?? 0) * 100)}%` }} />
    {mark !== undefined && <div className="absolute -top-0.5 h-3 w-0.5 bg-slate-500" style={{ right: `${Math.round(mark * 100)}%` }} title="سهم گذشتهٔ دوره" />}
  </div>
);

const KeyResultRow: React.FC<{ kr: KeyResult; editable: boolean; closed: boolean; tasks: Task[]; onChanged: (o?: Objective) => void }> = ({ kr, editable, closed, tasks, onChanged }) => {
  const [value, setValue] = useState(String(kr.currentValue));
  const [note, setNote] = useState('');
  const [linking, setLinking] = useState(false);
  const [picked, setPicked] = useState<string[]>(kr.taskIds);
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<Objective | void>, ok: string) => {
    setBusy(true);
    try { const o = await action(); showToast(ok, 'ok'); setLinking(false); setNote(''); onChanged(o || undefined); } catch (e) { showToast(userErrorMessage(e, 'انجام نشد.'), 'error'); } finally { setBusy(false); }
  };
  const unit = kr.unit ? ` ${kr.unit}` : '';
  return (
    <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/50">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{kr.title}</span>
        <span className="text-xs text-slate-500">{kr.kind === 'Metric' ? `${fa(kr.startValue)} ← ${fa(kr.currentValue)}${unit} → ${fa(kr.targetValue)}${unit}` : `${fa(kr.doneTasks)} از ${fa(kr.linkedTasks)} فعالیت انجام شد`}</span>
        <span className="mr-auto font-bold tabular-nums">{pct(kr.progress)}</span>
      </div>
      <Bar value={kr.progress} />
      {editable && !closed && kr.kind === 'Metric' && (
        <div className="flex flex-wrap items-center gap-2">
          <input type="number" className={inputClass} style={{ width: '8rem' }} value={value} onChange={(e) => setValue(e.target.value)} aria-label="مقدار فعلی" />
          <input className={inputClass} style={{ width: '14rem' }} placeholder="توضیح (اختیاری)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          <SecondaryButton type="button" disabled={busy || value.trim() === '' || !Number.isFinite(Number(value))} onClick={() => run(() => api.checkIn(kr.id, Number(value), note), 'مقدار ثبت شد.')}>ثبت مقدار</SecondaryButton>
        </div>
      )}
      {editable && !closed && kr.kind === 'Tasks' && !linking && <SecondaryButton type="button" onClick={() => { setPicked(kr.taskIds); setLinking(true); }}>انتخاب فعالیت‌ها</SecondaryButton>}
      {linking && (
        <div className="space-y-2">
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2 dark:border-slate-700">
            {tasks.map((t) => (
              <label key={t.id} className="flex items-center gap-2"><input type="checkbox" checked={picked.includes(t.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, t.id] : picked.filter((x) => x !== t.id))} /> {t.title}</label>
            ))}
            {tasks.length === 0 && <span className="text-xs text-slate-500">فعالیتی برای انتخاب نیست.</span>}
          </div>
          <div className="flex gap-2">
            <PrimaryButton type="button" disabled={busy || picked.length > 50} onClick={() => run(() => api.linkTasks(kr.id, picked), 'فعالیت‌ها پیوند خورد.')}>ثبت</PrimaryButton>
            <SecondaryButton type="button" onClick={() => setLinking(false)}>بازگشت</SecondaryButton>
          </div>
        </div>
      )}
      {editable && !closed && <button type="button" className="text-xs text-rose-600 cursor-pointer" onClick={() => { if (window.confirm('این نتیجهٔ کلیدی حذف شود؟')) run(() => api.deleteKeyResult(kr.id), 'حذف شد.'); }}>حذف نتیجهٔ کلیدی</button>}
    </div>
  );
};

const NewKeyResult: React.FC<{ objectiveId: string; onChanged: (o?: Objective) => void }> = ({ objectiveId, onChanged }) => {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'Metric' | 'Tasks'>('Metric');
  const [start, setStart] = useState('0');
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState('');
  const [busy, setBusy] = useState(false);
  if (!open) return <SecondaryButton type="button" onClick={() => setOpen(true)}>+ نتیجهٔ کلیدی</SecondaryButton>;
  const valid = title.trim() && (kind === 'Tasks' || (target.trim() !== '' && Number(target) !== Number(start)));
  return (
    <div className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
      <input className={inputClass} placeholder="مثلاً: فروش ماهانه به ۳۰۰ میلیون برسد" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} aria-label="عنوان نتیجهٔ کلیدی" />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select className={inputClass} style={{ width: '12rem' }} value={kind} onChange={(e) => setKind(e.target.value as 'Metric' | 'Tasks')} aria-label="نوع">
          <option value="Metric">عددی (از … به …)</option><option value="Tasks">بر اساس فعالیت‌های انجام‌شده</option>
        </select>
        {kind === 'Metric' && (<>
          <input type="number" className={inputClass} style={{ width: '6rem' }} value={start} onChange={(e) => setStart(e.target.value)} aria-label="شروع" placeholder="شروع" />
          <input type="number" className={inputClass} style={{ width: '6rem' }} value={target} onChange={(e) => setTarget(e.target.value)} aria-label="هدف" placeholder="هدف" />
          <input className={inputClass} style={{ width: '6rem' }} value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="واحد" placeholder="واحد" maxLength={30} />
        </>)}
      </div>
      <div className="flex gap-2">
        <PrimaryButton type="button" disabled={busy || !valid} onClick={async () => {
          setBusy(true);
          try { const o = await api.addKeyResult(objectiveId, { title, kind, startValue: Number(start) || 0, targetValue: kind === 'Metric' ? Number(target) : 1, unit }); setOpen(false); setTitle(''); setTarget(''); onChanged(o); } catch (e) { showToast(userErrorMessage(e, 'ثبت نشد.'), 'error'); } finally { setBusy(false); }
        }}>افزودن</PrimaryButton>
        <SecondaryButton type="button" onClick={() => setOpen(false)}>بازگشت</SecondaryButton>
      </div>
    </div>
  );
};

const ObjectiveForm: React.FC<{ onSaved: () => void; onCancel: () => void }> = ({ onSaved, onCancel }) => {
  const today = getIranTodayISO();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [start, setStart] = useState<string | undefined>(today);
  const [end, setEnd] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  return (
    <AdminCard className="space-y-3 p-4">
      <Field label="هدف" required><input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} placeholder="مثلاً: سهم بازار را در سه‌ماههٔ جدید افزایش دهیم" /></Field>
      <Field label="توضیح"><textarea className={inputClass} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} /></Field>
      <div className="flex flex-wrap gap-4">
        <Field label="شروع دوره" required><JalaliDatePicker value={start} onChange={setStart} ariaLabel="شروع دوره" /></Field>
        <Field label="پایان دوره" required><JalaliDatePicker value={end} onChange={setEnd} ariaLabel="پایان دوره" /></Field>
      </div>
      <div className="flex gap-2">
        <PrimaryButton type="button" disabled={busy || !title.trim() || !start || !end} onClick={async () => {
          setBusy(true);
          try { await api.saveObjective(null, { title, description, startDate: start!, endDate: end! }); showToast('هدف ثبت شد.', 'ok'); onSaved(); } catch (e) { showToast(userErrorMessage(e, 'ثبت نشد.'), 'error'); } finally { setBusy(false); }
        }}>ثبت هدف</PrimaryButton>
        <SecondaryButton type="button" onClick={onCancel}>بازگشت</SecondaryButton>
      </div>
    </AdminCard>
  );
};

/** «اهداف و نتایج کلیدی»: what the organization wants this period, how far each result has come, and whether that is on pace. */
export const OkrView: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const [status, setStatus] = useState<'active' | 'closed'>('active');
  const [mine, setMine] = useState(false);
  const [items, setItems] = useState<Objective[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    setError(null);
    api.listObjectives(status, mine).then(setItems).catch((e) => setError(userErrorMessage(e, 'اهداف بارگذاری نشد.')));
  }, [status, mine]);
  useEffect(() => { setItems(null); load(); }, [load]);
  const replace = (o?: Objective) => (o ? setItems((cur) => cur && cur.map((x) => (x.id === o.id ? o : x))) : load());
  const openTasks = tasks.filter((t) => t.status !== 'completed');

  return (
    <div className="w-full space-y-4" dir="rtl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"><Target className="h-6 w-6 text-indigo-600" /> اهداف و نتایج کلیدی</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">هر هدف چند نتیجهٔ قابل‌اندازه‌گیری دارد؛ پیشرفت از روی مقدارهای ثبت‌شده یا فعالیت‌های پیوندخورده محاسبه می‌شود. همهٔ اعضای سازمان اهداف را می‌بینند.</p>
        </div>
        <PrimaryButton type="button" onClick={() => setCreating(true)}>+ هدف جدید</PrimaryButton>
      </div>
      {creating && <ObjectiveForm onCancel={() => setCreating(false)} onSaved={() => { setCreating(false); load(); }} />}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {([['active', 'فعال'], ['closed', 'بسته‌شده']] as const).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setStatus(k)} className={`rounded-full px-4 py-1.5 font-bold cursor-pointer ${status === k ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>{label}</button>
        ))}
        <label className="mr-3 flex items-center gap-2"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> فقط اهداف من</label>
      </div>
      {error && <Notice type="error">{error}</Notice>}
      {!items && !error && <div className="py-10 text-center text-sm text-slate-500">در حال بارگذاری…</div>}
      {items && items.length === 0 && <AdminCard className="p-10 text-center text-sm text-slate-500">هدفی ثبت نشده است.</AdminCard>}
      {items?.map((o) => {
        const p = pace(o);
        return (
          <AdminCard key={o.id} className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-extrabold">{o.title}</h3>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${p.cls}`}>{p.text}</span>
              <span className="text-xs text-slate-500">{o.ownerName || '—'} · {faDay(o.startDate)} تا {faDay(o.endDate)}</span>
              <span className="mr-auto text-lg font-extrabold tabular-nums">{pct(o.progress)}</span>
            </div>
            {o.description && <p className="text-sm text-slate-600 dark:text-slate-300">{o.description}</p>}
            <Bar value={o.progress} mark={o.expectedProgress} />
            <div className="space-y-2">
              {o.keyResults.map((kr) => <KeyResultRow key={kr.id} kr={kr} editable={o.canEdit} closed={o.status === 'Closed'} tasks={openTasks} onChanged={replace} />)}
              {o.canEdit && o.status === 'Active' && <NewKeyResult objectiveId={o.id} onChanged={replace} />}
            </div>
            {o.canEdit && (
              <div className="flex gap-3 text-xs">
                <button type="button" className="cursor-pointer text-indigo-700" onClick={() => api.closeObjective(o.id, o.status === 'Active').then(replace).catch((e) => showToast(userErrorMessage(e, 'انجام نشد.'), 'error'))}>{o.status === 'Active' ? 'بستن هدف' : 'بازکردن هدف'}</button>
                <button type="button" className="cursor-pointer text-rose-600" onClick={() => { if (window.confirm('این هدف با همهٔ نتایجش حذف شود؟')) api.deleteObjective(o.id).then(() => load()).catch((e) => showToast(userErrorMessage(e, 'حذف نشد.'), 'error')); }}>حذف هدف</button>
              </div>
            )}
          </AdminCard>
        );
      })}
    </div>
  );
};
