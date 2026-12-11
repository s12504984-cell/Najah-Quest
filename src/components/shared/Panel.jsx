export function Panel({
  title = '',
  description = '',
  actions = null,
  children,
}) {
  return (
    <section className="min-w-0 rounded-xl border border-line/65 bg-panel p-4 shadow-sm sm:p-5">
      {(title || description || actions) && (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-xl font-bold break-words">{title}</h2>
            )}
            {description && (
              <p className="mt-1 text-sm text-muted">{description}</p>
            )}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
