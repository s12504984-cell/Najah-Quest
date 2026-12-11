import { useEffect, useId, useRef } from 'react';

export function Dialog({ open = false, title, onClose, children }) {
  const dialog = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
    return () => {
      if (element.open) element.close();
    };
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.('escape');
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.('backdrop');
      }}
      className="fixed inset-0 m-auto max-h-[min(88dvh,48rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-line bg-panel p-0 text-foreground shadow-2xl backdrop:bg-inset/80"
    >
      <div className="p-4 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-2">
          <h2 id={titleId} className="text-xl font-extrabold">
            {title}
          </h2>
          <button
            type="button"
            className="grid size-11 shrink-0 place-content-center rounded-lg text-2xl text-muted hover:bg-raised"
            onClick={() => onClose?.('cancel')}
            aria-label="إغلاق"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
