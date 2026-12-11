export function AsyncState({ status, message = '', onRetry, children }) {
  if (status === 'idle') return null;
  if (status === 'ready') return children ?? null;
  const fallback = {
    loading: 'جارٍ تحميل البيانات…',
    empty: 'لا توجد بيانات لعرضها.',
    error: 'تعذّر جلب البيانات.',
  };
  return (
    <>
      <div
        className="my-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-inset/50 p-4 text-sm"
        role={status === 'error' ? 'alert' : 'status'}
      >
        <p className={status === 'error' ? 'text-rose-200' : 'text-muted'}>
          {message || fallback[status]}
        </p>
        {status === 'error' && onRetry && (
          <button className="btn-secondary" type="button" onClick={onRetry}>
            إعادة المحاولة
          </button>
        )}
      </div>
      {children}
    </>
  );
}
