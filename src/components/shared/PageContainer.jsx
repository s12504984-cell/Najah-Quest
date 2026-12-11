export function PageContainer({
  title,
  subtitle = '',
  actions = null,
  children,
}) {
  return (
    <div className="mx-auto w-full min-w-0 max-w-[90rem] px-4 pt-6 pb-10 md:px-6 md:pt-8 xl:px-8">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1
            tabIndex={-1}
            className="text-[clamp(1.75rem,3.7vw,3rem)] leading-tight font-black break-words"
          >
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted md:text-base">
              {subtitle}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </header>
      {children}
    </div>
  );
}
