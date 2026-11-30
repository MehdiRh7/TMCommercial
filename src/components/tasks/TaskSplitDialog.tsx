import React, { useMemo, useState } from 'react';
import { Paperclip, Plus, Trash2, UserCheck, X } from 'lucide-react';
import { MAX_ATTACHMENT_BYTES, MAX_ATTACHMENT_LABEL, type Attachment, type Task, type User } from '../../types';
import { AdminDialog, Field, inputClass, Notice, PrimaryButton, SecondaryButton } from '../admin/AdminUi';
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

/**
 * «تقسیم به چند فعالیت»: the task becomes several tasks of its own, each given to its own people - the person
 * splitting may keep a part by choosing themselves. A part may take attachments of the task (copies), carry its
 * own description and its own due date, which cannot be later than the task's. The task itself stays, locked.
 */
export const TaskSplitDialog: React.FC<{ task: Task; currentUser: User; onClose: () => void }> = ({ task, currentUser, onClose }) => {
  const { people, postOf, ready } = useAssignableUsers(currentUser);
  const [parts, setParts] = useState<PartDraft[]>([emptyPart(1), emptyPart(2)]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);

  const everyone = useMemo(() => [currentUser, ...people], [currentUser, people]);
  const nameOf = (id: string) => (id === currentUser.id ? 'خودم' : everyone.find((u) => u.id === id)?.name || everyone.find((u) => u.id === id)?.username || '—');
  const attachments = task.attachments || [];

  const change = (key: number, patch: Partial<PartDraft>) => setParts((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  const addPart = () => setParts((list) => (list.length >= MAX_PARTS ? list : [...list, emptyPart(Math.max(...list.map((p) => p.key)) + 1)]));
  const removePart = (key: number) => setParts((list) => (list.length <= 2 ? list : list.filter((p) => p.key !== key)));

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

  const problems = parts.map((p) => {
    if (!p.title.trim()) return 'عنوان را بنویسید.';
    if (p.people.length === 0) return 'دست‌کم یک مسئول انتخاب کنید.';
    if (p.dueDate && p.dueDate > task.dueDate) return 'موعد نمی‌تواند از موعد فعالیت اصلی دیرتر باشد.';
    return '';
  });
  const valid = problems.every((m) => !m);

  const save = async () => {
    if (!valid) { setError('بخش‌های دارای ایراد را اصلاح کنید.'); return; }
    setSaving(true);
    try {
      const made = await splitTask(task.id, parts.map((p) => ({
        title: p.title,
        description: p.description,
        dueDate: p.dueDate,
        responsibleUserIds: p.people,
        fileLinkIds: p.files,
      })), note);
      showToast(`فعالیت به ${toPersianDigits(parts.length)} فعالیت تقسیم شد.`, 'ok');
      // The parts exist now: the files added for a part go to it (one by one, like any file added to a task).
      const failed: string[] = [];
      for (const [index, part] of parts.entries()) {
        for (const file of part.newFiles) {
          try { await uploadTaskAttachment(made.partIds[index], file); } catch { failed.push(`«${file.name}» (بخش ${toPersianDigits(index + 1)})`); }
        }
      }
      if (failed.length > 0) showToast(`این فایل‌ها بارگذاری نشدند؛ از خود بخش دوباره اضافه کنید: ${failed.join('، ')}`, 'error');
      onClose();
    } catch (err) {
      setError(userErrorMessage(err, 'فعالیت تقسیم نشد.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminDialog
      title={`تقسیم «${task.title}»`}
      wide
      onClose={onClose}
      footer={
        <>
          <SecondaryButton type="button" onClick={onClose}>انصراف</SecondaryButton>
          <PrimaryButton type="button" disabled={saving || reading || !ready} onClick={save}>تقسیم به {toPersianDigits(parts.length)} فعالیت</PrimaryButton>
        </>
      }
    >
      {error && <Notice type="error">{error}</Notice>}
      <div className="rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/30 px-3.5 py-2.5 text-xs leading-6 text-indigo-900 dark:text-indigo-200">
        هر بخش یک فعالیت تازه می‌شود و به افراد خودش سپرده می‌شود؛ بخشی را هم می‌توانید برای خودتان نگه دارید.
        فعالیت اصلی در تاریخچه می‌ماند و حذف نمی‌شود، اما دیگر قابل تغییر نیست و «درحال اجرا» می‌شود؛ وقتی همه‌ی بخش‌ها خاتمه یافتند، با تأیید مالک یا مسئولش خاتمه می‌یابد.
        <div className="mt-1 text-[11px] opacity-80">موعد فعالیت اصلی: {formatJalaliDay(task.dueDate)}؛ موعد هیچ بخشی نمی‌تواند دیرتر باشد.</div>
      </div>

      <div className="space-y-3">
        {parts.map((part, index) => {
          const remaining = everyone.filter((u) => !part.people.includes(u.id) && u.id !== currentUser.id);
          const problem = problems[index];
          return (
            <section key={part.key} className={`rounded-2xl border p-3.5 space-y-3 ${problem && error ? 'border-rose-300 dark:border-rose-500/50' : 'border-slate-200 dark:border-slate-700/70'} bg-white dark:bg-slate-800/40`}>
              <header className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-[11px] flex items-center justify-center">{toPersianDigits(index + 1)}</span>
                  بخش {toPersianDigits(index + 1)}
                </h4>
                {parts.length > 2 && (
                  <button type="button" onClick={() => removePart(part.key)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer" aria-label={`حذف بخش ${index + 1}`}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </header>

              <Field label="عنوان" required>
                <input className={inputClass} value={part.title} maxLength={200} onChange={(e) => change(part.key, { title: e.target.value })} placeholder="مثلاً «تهیه گزارش مالی»" />
              </Field>

              <Field label="توضیحات" hint="خالی بگذارید تا بخش بدون توضیح ساخته شود.">
                <textarea className={`${inputClass} min-h-16`} value={part.description} maxLength={4000} onChange={(e) => change(part.key, { description: e.target.value })} />
                {task.description && !part.description && (
                  <button type="button" className="mt-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer" onClick={() => change(part.key, { description: task.description || '' })}>
                    استفاده از توضیحات فعالیت اصلی
                  </button>
                )}
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="موعد" hint="خالی: همان موعد فعالیت اصلی.">
                  <JalaliDatePicker value={part.dueDate} onChange={(v) => change(part.key, { dueDate: v })} ariaLabel={`موعد بخش ${index + 1}`} />
                </Field>

                <Field label="مسئول" required>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    {part.people.map((id) => (
                      <span key={id} className={`inline-flex items-center gap-1 pl-1 pr-2 py-0.5 rounded-full text-[11px] font-bold ${id === currentUser.id ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200' : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'}`}>
                        {nameOf(id)}
                        <button type="button" onClick={() => change(part.key, { people: part.people.filter((x) => x !== id) })} className="p-0.5 rounded-full hover:bg-black/10 cursor-pointer" aria-label="برداشتن">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {!part.people.includes(currentUser.id) && (
                      <button type="button" onClick={() => change(part.key, { people: [...part.people, currentUser.id] })} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-dashed border-emerald-400 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold cursor-pointer">
                        <UserCheck className="w-3 h-3" /> برای خودم
                      </button>
                    )}
                  </div>
                  <select className={inputClass} value="" onChange={(e) => e.target.value && change(part.key, { people: [...part.people, e.target.value] })} aria-label={`افزودن مسئول بخش ${index + 1}`}>
                    <option value="">{ready ? 'افزودن مسئول…' : 'در حال خواندن فهرست…'}</option>
                    {remaining.map((u) => <option key={u.id} value={u.id}>{(u.name || u.username) + (postOf.get(u.id) ? ` — ${postOf.get(u.id)}` : '')}</option>)}
                  </select>
                </Field>
              </div>

              {attachments.length > 0 && (
                <div>
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1"><Paperclip className="w-3.5 h-3.5" />پیوست‌هایی که به این بخش برسد</div>
                  <div className="space-y-1">
                    {attachments.map((a) => (
                      <label key={a.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                        <input type="checkbox" checked={part.files.includes(a.id)} onChange={(e) => change(part.key, { files: e.target.checked ? [...part.files, a.id] : part.files.filter((x) => x !== a.id) })} />
                        <span className="truncate">{a.name}</span>
                        <span className="text-slate-400">({formatFileSize(a.size)})</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-indigo-400 cursor-pointer">
                  <Paperclip className="w-3.5 h-3.5" /> افزودن پیوست تازه برای این بخش
                  <input type="file" multiple accept={ALLOWED_UPLOAD_ACCEPT} className="hidden" onChange={(e) => { void addFiles(part.key, e.target.files); e.target.value = ''; }} />
                </label>
                {part.newFiles.length > 0 && (
                  <ul className="mt-1.5 space-y-1">
                    {part.newFiles.map((f) => (
                      <li key={f.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                        <Paperclip className="w-3 h-3 text-slate-400" /><span className="truncate">{f.name}</span><span className="text-slate-400">({formatFileSize(f.size)})</span>
                        <button type="button" onClick={() => change(part.key, { newFiles: part.newFiles.filter((x) => x.id !== f.id) })} className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer" aria-label="برداشتن فایل"><X className="w-3 h-3" /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {problem && error && <p className="text-[11px] font-bold text-rose-600">{problem}</p>}
            </section>
          );
        })}
      </div>

      {parts.length < MAX_PARTS && (
        <button type="button" onClick={addPart} className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-700 cursor-pointer">
          <Plus className="w-4 h-4" /> افزودن بخش
        </button>
      )}

      <Field label="توضیح تقسیم" hint="اختیاری؛ در تاریخچه و گفتگوی فعالیت اصلی می‌ماند.">
        <textarea className={`${inputClass} min-h-16`} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </AdminDialog>
  );
};
