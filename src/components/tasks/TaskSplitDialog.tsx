import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ClipboardList, Info, Paperclip, Plus, Trash2, UserCheck, X } from 'lucide-react';
import { MAX_ATTACHMENT_BYTES, MAX_ATTACHMENT_LABEL, type Attachment, type Task, type User } from '../../types';
import { AdminDialog, Notice, PrimaryButton, SecondaryButton } from '../admin/AdminUi';
import { JalaliDatePicker } from '../JalaliDatePicker';
import { showToast } from '../../utils/toast';
import { userErrorMessage } from '../../utils/errorMessages';
import { formatFileSize, formatJalaliDay, toPersianDigits } from '../../utils/helpers';
import { splitTask } from '../../services/taskFeaturesApi';
import { uploadTaskAttachment } from '../../services/nexusApi';
import { readFileAsDataUrl } from '../../utils/storage';
import { isAllowedUploadFile, UPLOAD_TYPE_ERROR_MESSAGE, ALLOWED_UPLOAD_ACCEPT } from '../../utils/uploadPolicy';
import { useAssignableUsers } from './useAssignableUsers';

const MAX_PARTS = 20;

interface PartDraft {
  key: number;
  title: string;
  description: string;
  /** yyyy-MM-dd; empty means the split task's own due date. */
  dueDate: string | undefined;
  people: string[];
  /** Attachments of the split task this part gets a copy of (Attachment.id). */
  files: string[];
  /** Files added for this part alone. */
  newFiles: Attachment[];
}

const emptyPart = (key: number): PartDraft => ({ key, title: '', description: '', dueDate: undefined, people: [], files: [], newFiles: [] });

const cell = 'w-full h-9 rounded-lg border bg-white dark:bg-slate-900 px-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500';
const ok = 'border-slate-200 dark:border-slate-700';
const bad = 'border-rose-400 dark:border-rose-500';
const COLUMNS = 'md:grid-cols-[2rem_minmax(0,1fr)_16rem_10.5rem_4.75rem]';

/**
 * «تقسیم به چند فعالیت»: one row for each new task - title, who gets it, its due date - in a table that is filled in
 * like a sheet (Enter in a title opens the next row; a list of titles can be pasted at once; one person or day can be
 * given to every row). A row opens for the rarer things: a description and attachments (copies of the task's own, or
 * new files). The task being split stays, locked.
 */
export const TaskSplitDialog: React.FC<{ task: Task; currentUser: User; onClose: () => void }> = ({ task, currentUser, onClose }) => {
  const { people, postOf, ready } = useAssignableUsers(currentUser);
  const [parts, setParts] = useState<PartDraft[]>([emptyPart(1), emptyPart(2)]);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState('');
  const [bulkDue, setBulkDue] = useState<string | undefined>(undefined);
  const [focusKey, setFocusKey] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const everyone = useMemo(() => [currentUser, ...people], [currentUser, people]);
  const nameOf = (id: string) => (id === currentUser.id ? 'خودم' : everyone.find((u) => u.id === id)?.name || everyone.find((u) => u.id === id)?.username || '—');
  const attachments = task.attachments || [];

  useEffect(() => {
    if (focusKey === null) return;
    document.querySelector<HTMLInputElement>(`[data-title="${focusKey}"]`)?.focus();
    setFocusKey(null);
  }, [focusKey, parts]);

  const change = (key: number, patch: Partial<PartDraft>) => setParts((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  const nextKey = (list: PartDraft[]) => Math.max(0, ...list.map((p) => p.key)) + 1;
  const addPart = (focus = true) => setParts((list) => {
    if (list.length >= MAX_PARTS) return list;
    const key = nextKey(list);
    if (focus) setFocusKey(key);
    return [...list, emptyPart(key)];
  });
  const removePart = (key: number) => setParts((list) => (list.length <= 2 ? list : list.filter((p) => p.key !== key)));
  const toggleOpen = (key: number) => setOpen((set) => { const next = new Set(set); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  const addPerson = (key: number, id: string) => id && setParts((list) => list.map((p) => (p.key === key && !p.people.includes(id) ? { ...p, people: [...p.people, id] } : p)));

  /** Every non-empty line becomes a row (the empty rows are used first). */
  const applyPasted = () => {
    const titles = pasted.split('\n').map((t) => t.trim()).filter(Boolean);
    if (titles.length === 0) return;
    setParts((list) => {
      const next = [...list];
      for (const title of titles) {
        const empty = next.find((p) => !p.title.trim() && p.people.length === 0 && !p.description && p.newFiles.length === 0);
        if (empty) empty.title = title;
        else if (next.length < MAX_PARTS) next.push({ ...emptyPart(nextKey(next)), title });
      }
      return next.map((p) => ({ ...p }));
    });
    setPasted('');
    setPasting(false);
  };

  const addFiles = async (key: number, list: FileList | null) => {
    if (!list || list.length === 0) return;
    setReading(true);
    try {
      const added: Attachment[] = [];
      for (const file of Array.from(list)) {
        if (!isAllowedUploadFile(file)) { setError(UPLOAD_TYPE_ERROR_MESSAGE); continue; }
        if (file.size > MAX_ATTACHMENT_BYTES) { setError(`حجم فایل «${file.name}» بیشتر از ${MAX_ATTACHMENT_LABEL} است.`); continue; }
        added.push({
          id: `new-${key}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name, size: file.size, type: file.type || 'application/octet-stream',
          dataUrl: await readFileAsDataUrl(file), createdAt: new Date().toISOString(),
        });
      }
      setParts((current) => current.map((p) => (p.key === key ? { ...p, newFiles: [...p.newFiles, ...added] } : p)));
    } catch {
      setError('خواندن فایل انجام نشد. دوباره تلاش کنید.');
    } finally {
      setReading(false);
    }
  };

  const problems = parts.map((p) => ({
    title: !p.title.trim() ? 'عنوان را بنویسید.' : '',
    people: p.people.length === 0 ? 'مسئول را انتخاب کنید.' : '',
    due: p.dueDate && p.dueDate > task.dueDate ? 'موعد از موعد فعالیت اصلی دیرتر است.' : '',
  }));
  const valid = problems.every((m) => !m.title && !m.people && !m.due);

  const save = async () => {
    if (!valid) { setShowErrors(true); setError('خانه‌های قرمز را کامل کنید.'); return; }
    setSaving(true);
    try {
      const made = await splitTask(task.id, parts.map((p) => ({
        title: p.title, description: p.description, dueDate: p.dueDate, responsibleUserIds: p.people, fileLinkIds: p.files,
      })), note);
      showToast(`فعالیت به ${toPersianDigits(parts.length)} فعالیت تقسیم شد.`, 'ok');
      // The parts exist now: the files added for a part go to it (one by one, like any file added to a task).
      const failed: string[] = [];
      for (const [index, part] of parts.entries()) {
        for (const file of part.newFiles) {
          try { await uploadTaskAttachment(made.partIds[index], file); } catch { failed.push(`«${file.name}» (ردیف ${toPersianDigits(index + 1)})`); }
        }
      }
      if (failed.length > 0) showToast(`این فایل‌ها بارگذاری نشدند؛ از خود فعالیت دوباره اضافه کنید: ${failed.join('، ')}`, 'error');
      onClose();
    } catch (err) {
      setError(userErrorMessage(err, 'فعالیت تقسیم نشد.'));
    } finally {
      setSaving(false);
    }
  };

  const personSelect = (key: number, taken: string[], label: string) => (
    <select
      className={`${cell} ${ok} !h-8 text-xs`}
      value=""
      onChange={(e) => { addPerson(key, e.target.value); e.target.value = ''; }}
      aria-label={label}
    >
      <option value="">{ready ? 'افزودن مسئول…' : 'در حال خواندن…'}</option>
      {!taken.includes(currentUser.id) && <option value={currentUser.id}>خودم</option>}
      {people.filter((u) => !taken.includes(u.id)).map((u) => <option key={u.id} value={u.id}>{(u.name || u.username) + (postOf.get(u.id) ? ` — ${postOf.get(u.id)}` : '')}</option>)}
    </select>
  );

  return (
    <AdminDialog
      title={`تقسیم «${task.title}»`}
      xwide
      onClose={onClose}
      footer={
        <>
          <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">
            {toPersianDigits(parts.length)} فعالیت تازه · موعد فعالیت اصلی: {formatJalaliDay(task.dueDate)}
          </span>
          <SecondaryButton type="button" onClick={onClose}>انصراف</SecondaryButton>
          <PrimaryButton type="button" disabled={saving || reading || !ready} onClick={save}>تقسیم به {toPersianDigits(parts.length)} فعالیت</PrimaryButton>
        </>
      }
    >
      {error && <Notice type="error">{error}</Notice>}

      <div className="flex items-start gap-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/30 px-3 py-2 text-xs leading-6 text-indigo-900 dark:text-indigo-200">
        <Info className="w-4 h-4 mt-1 shrink-0" />
        <span>
          هر ردیف یک فعالیت تازه است. فعالیت اصلی در تاریخچه می‌ماند و قفل می‌شود؛ «درحال اجرا» می‌شود و وقتی همه‌ی بخش‌ها خاتمه یافتند، با تأیید مالک یا مسئولش خاتمه می‌یابد.
          موعد هر بخش خالی بماند یعنی همان موعد فعالیت اصلی؛ دیرتر از آن نمی‌شود.
        </span>
      </div>

      {/* Quick tools */}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setPasting((v) => !v)} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
          <ClipboardList className="w-3.5 h-3.5" /> چسباندن فهرست عنوان‌ها
        </button>
        <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          مسئول همه‌ی ردیف‌ها
          <select
            className={`${cell} ${ok} !h-8 !w-44 text-xs`}
            value=""
            onChange={(e) => { const id = e.target.value; if (id) setParts((list) => list.map((p) => (p.people.includes(id) ? p : { ...p, people: [...p.people, id] }))); e.target.value = ''; }}
          >
            <option value="">انتخاب…</option>
            <option value={currentUser.id}>خودم</option>
            {people.map((u) => <option key={u.id} value={u.id}>{u.name || u.username}</option>)}
          </select>
        </label>
        <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          موعد همه‌ی ردیف‌ها
          <div className="w-36"><JalaliDatePicker value={bulkDue} onChange={(v) => { setBulkDue(v); if (v) setParts((list) => list.map((p) => ({ ...p, dueDate: v }))); }} ariaLabel="موعد همه‌ی ردیف‌ها" /></div>
        </div>
      </div>

      {pasting && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">هر خط یک عنوان؛ برای هر خط یک ردیف ساخته می‌شود.</p>
          <textarea className={`${cell} ${ok} !h-28 py-2`} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder={'تهیه گزارش مالی\nتهیه گزارش فنی\nجمع‌بندی'} autoFocus />
          <div className="flex gap-2">
            <PrimaryButton type="button" className="!px-4 !py-1.5 !text-xs" onClick={applyPasted}>افزودن ردیف‌ها</PrimaryButton>
            <SecondaryButton type="button" className="!px-4 !py-1.5 !text-xs" onClick={() => { setPasting(false); setPasted(''); }}>بستن</SecondaryButton>
          </div>
        </div>
      )}

      {/* The table */}
      <div ref={scroller} className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className={`hidden md:grid ${COLUMNS} gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-500 dark:text-slate-400`}>
          <span>#</span><span>عنوان</span><span>مسئول</span><span>موعد</span><span />
        </div>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {parts.map((part, index) => {
            const pr = problems[index];
            const expanded = open.has(part.key);
            const hasMore = !!part.description.trim() || part.files.length > 0 || part.newFiles.length > 0;
            return (
              <li key={part.key} className="px-3 py-2.5">
                <div className={`grid grid-cols-1 ${COLUMNS} gap-2 items-start`}>
                  <span className="hidden md:flex w-6 h-9 items-center justify-center text-xs font-bold text-slate-400 tabular-nums">{toPersianDigits(index + 1)}</span>

                  <div>
                    <span className="md:hidden text-[11px] font-bold text-slate-500">ردیف {toPersianDigits(index + 1)} · عنوان</span>
                    <input
                      data-title={part.key}
                      className={`${cell} ${showErrors && pr.title ? bad : ok}`}
                      value={part.title}
                      maxLength={200}
                      placeholder="عنوان فعالیت…"
                      onChange={(e) => change(part.key, { title: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          const last = parts[parts.length - 1].key === part.key;
                          if (last) addPart(); else {
                            const next = parts[index + 1];
                            document.querySelector<HTMLInputElement>(`[data-title="${next.key}"]`)?.focus();
                          }
                        }
                      }}
                    />
                  </div>

                  <div className={`min-w-0 ${showErrors && pr.people ? 'rounded-lg ring-1 ring-rose-400 p-0.5' : ''}`}>
                    <span className="md:hidden text-[11px] font-bold text-slate-500">مسئول</span>
                    {part.people.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-1">
                        {part.people.map((id) => (
                          <span key={id} className={`inline-flex items-center gap-0.5 pl-0.5 pr-2 py-0.5 rounded-full text-[11px] font-bold ${id === currentUser.id ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200' : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'}`}>
                            {nameOf(id)}
                            <button type="button" onClick={() => change(part.key, { people: part.people.filter((x) => x !== id) })} className="p-0.5 rounded-full hover:bg-black/10 cursor-pointer" aria-label="برداشتن"><X className="w-3 h-3" /></button>
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <div className="flex-1 min-w-0">{personSelect(part.key, part.people, `مسئول ردیف ${index + 1}`)}</div>
                      {!part.people.includes(currentUser.id) && (
                        <button type="button" onClick={() => addPerson(part.key, currentUser.id)} title="برای خودم" aria-label="برای خودم" className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg border border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 cursor-pointer">
                          <UserCheck className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="md:hidden text-[11px] font-bold text-slate-500">موعد</span>
                    <JalaliDatePicker value={part.dueDate} onChange={(v) => change(part.key, { dueDate: v })} ariaLabel={`موعد ردیف ${index + 1}`} placeholder="موعد اصلی" />
                    {showErrors && pr.due && <p className="text-[10px] font-bold text-rose-600 mt-0.5">{pr.due}</p>}
                  </div>

                  <div className="flex items-center gap-1 justify-end md:justify-start">
                    <button type="button" onClick={() => toggleOpen(part.key)} aria-expanded={expanded} title="توضیحات و پیوست" className={`relative h-9 w-9 inline-flex items-center justify-center rounded-lg border cursor-pointer ${expanded ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10' : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                      <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                      {hasMore && !expanded && <span className="absolute top-1 left-1 w-2 h-2 rounded-full bg-indigo-500" aria-hidden="true" />}
                    </button>
                    {parts.length > 2 && (
                      <button type="button" onClick={() => removePart(part.key)} title="حذف ردیف" aria-label={`حذف ردیف ${index + 1}`} className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {expanded && (
                  <div className="mt-2 grid grid-cols-1 lg:grid-cols-2 gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-700/60 p-3">
                    {/* Description */}
                    <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                      <header>
                        <h5 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">توضیحات این فعالیت</h5>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">اختیاری. اگر خالی بماند، فعالیت بدون توضیح ساخته می‌شود.</p>
                      </header>
                      <textarea className={`${cell} ${ok} !h-24 py-2`} value={part.description} maxLength={4000} onChange={(e) => change(part.key, { description: e.target.value })} placeholder="توضیح این بخش را بنویسید…" />
                      {task.description && !part.description && (
                        <button type="button" className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer" onClick={() => change(part.key, { description: task.description || '' })}>
                          ← کپی توضیحات فعالیت اصلی در اینجا
                        </button>
                      )}
                    </section>

                    {/* Attachments */}
                    <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 space-y-3">
                      <header>
                        <h5 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"><Paperclip className="w-3.5 h-3.5" />پیوست‌های این فعالیت</h5>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">اختیاری. از پیوست‌های فعالیت اصلی انتخاب کنید یا فایل تازه بگذارید.</p>
                      </header>

                      <div>
                        <h6 className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">پیوست‌های فعالیت اصلی <span className="font-normal text-slate-400">(تیک بزنید تا یک نسخه به این فعالیت برسد)</span></h6>
                        {attachments.length > 0 ? (
                          <div className="space-y-1">
                            {attachments.map((a) => (
                              <label key={a.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                                <input type="checkbox" checked={part.files.includes(a.id)} onChange={(e) => change(part.key, { files: e.target.checked ? [...part.files, a.id] : part.files.filter((x) => x !== a.id) })} />
                                <span className="truncate flex-1">{a.name}</span>
                                <span className="text-slate-400 shrink-0">{formatFileSize(a.size)}</span>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400">فعالیت اصلی پیوستی ندارد.</p>
                        )}
                      </div>

                      <div className="border-t border-slate-100 dark:border-slate-800 pt-2">
                        <h6 className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">پیوست تازه <span className="font-normal text-slate-400">(فقط برای همین فعالیت)</span></h6>
                        {part.newFiles.map((f) => (
                          <div key={f.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                            <Paperclip className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate flex-1">{f.name}</span>
                            <span className="text-slate-400 shrink-0">{formatFileSize(f.size)}</span>
                            <button type="button" onClick={() => change(part.key, { newFiles: part.newFiles.filter((x) => x.id !== f.id) })} className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer" aria-label="برداشتن فایل"><X className="w-3 h-3" /></button>
                          </div>
                        ))}
                        <label className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-indigo-400 cursor-pointer">
                          <Plus className="w-3.5 h-3.5" /> انتخاب فایل
                          <input type="file" multiple accept={ALLOWED_UPLOAD_ACCEPT} className="hidden" onChange={(e) => { void addFiles(part.key, e.target.files); e.target.value = ''; }} />
                        </label>
                      </div>
                    </section>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {parts.length < MAX_PARTS && (
          <button type="button" onClick={() => addPart()} className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 border-t border-slate-200 dark:border-slate-700 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50/60 dark:hover:bg-indigo-500/10 cursor-pointer">
            <Plus className="w-4 h-4" /> افزودن ردیف
          </button>
        )}
      </div>

      <div>
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1 block">توضیح تقسیم (اختیاری؛ در تاریخچه و گفتگوی فعالیت اصلی می‌ماند)</label>
        <textarea className={`${cell} ${ok} !h-16 py-2`} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
      </div>
    </AdminDialog>
  );
};
