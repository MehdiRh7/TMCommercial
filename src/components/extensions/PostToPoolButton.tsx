import React, { useState } from 'react';
import { Hand } from 'lucide-react';
import { SecondaryButton } from '../admin/AdminUi';
import { showToast } from '../../utils/toast';
import { userErrorMessage } from '../../utils/errorMessages';
import { postToPool } from '../../services/poolApi';

/** For the creator of a task nobody is responsible for: puts it in the pool for anyone to take. */
export const PostToPoolButton: React.FC<{ taskId: string }> = ({ taskId }) => {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  if (done) return <p className="text-xs text-emerald-700 dark:text-emerald-300">این فعالیت در استخر گذاشته شد؛ هر کس بردارد، مسئول آن می‌شود.</p>;
  return (
    <SecondaryButton type="button" disabled={busy} onClick={async () => {
      setBusy(true);
      try { await postToPool(taskId); setDone(true); showToast('فعالیت در استخر گذاشته شد.', 'ok'); } catch (e) { showToast(userErrorMessage(e, 'انجام نشد.'), 'error'); } finally { setBusy(false); }
    }}><Hand className="inline h-4 w-4" /> گذاشتن در استخر</SecondaryButton>
  );
};
