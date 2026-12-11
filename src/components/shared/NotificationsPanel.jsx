import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ROUTES, pageUrl } from '../../routes/routes.js';
import { Dialog } from './Dialog.jsx';
import { AsyncState } from './AsyncState.jsx';

export function NotificationsPanel({
  open = false,
  items = [],
  status = 'idle',
  onRead,
  onClose,
  onRetry,
}) {
  const navigate = useNavigate();
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');

  async function activate(item, follow) {
    if (follow && !Object.hasOwn(ROUTES, item.targetPageId)) {
      setError('وجهة التنبيه غير متاحة.');
      return;
    }
    setPending(item.id);
    setError('');
    try {
      if (!item.readAt) await onRead(item.id);
      if (follow) {
        onClose();
        navigate(pageUrl(item.targetPageId));
      }
    } catch {
      setError('تعذّر تحديث التنبيه.');
    } finally {
      setPending(null);
    }
  }

  return (
    <Dialog open={open} title="التنبيهات" onClose={onClose}>
      <AsyncState
        status={status}
        onRetry={onRetry}
        message={status === 'empty' ? 'لا توجد تنبيهات.' : ''}
      />
      {error && (
        <p role="alert" className="mb-3 text-rose-200">
          {error}
        </p>
      )}
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="rounded-lg border border-line p-3">
            <p className="font-bold">{item.title.ar}</p>
            <p className="text-sm text-muted">{item.body.ar}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {!item.readAt && (
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={pending !== null}
                  onClick={() => activate(item, false)}
                >
                  وضع علامة مقروء
                </button>
              )}
              {item.targetPageId && (
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={pending !== null}
                  onClick={() => activate(item, true)}
                >
                  فتح الصفحة
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
