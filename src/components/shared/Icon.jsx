export function Icon({ name, filled = false, className = '' }) {
  return (
    <span
      className={'material-symbols-outlined shrink-0 ' + className}
      aria-hidden="true"
      translate="no"
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
    >
      {name}
    </span>
  );
}
