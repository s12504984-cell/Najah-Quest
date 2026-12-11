export function FormField({
  id,
  label,
  hint = '',
  error = '',
  required = false,
  children,
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
        {required && (
          <span className="ms-1 text-primary" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p id={id + '-hint'} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={id + '-error'} className="text-sm text-rose-200">
          {error}
        </p>
      )}
    </div>
  );
}
