import { Icon } from './Icon.jsx';

export function Action({ icon, variant = 'secondary', children, ...props }) {
  return (
    <button className={'btn-' + variant} type="button" {...props}>
      {icon && <Icon name={icon} />} {children}
    </button>
  );
}

export function Field({ label, options, wide, ...props }) {
  const control = { className: 'field-control', ...props };
  return (
    <label className={wide ? 'grid gap-1 sm:col-span-2' : 'grid min-w-0 gap-1'}>
      <span className="text-sm font-bold">{label}</span>
      {options ? (
        <select {...control}>
          {options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      ) : (
        <input {...control} />
      )}
    </label>
  );
}

export function Notice({ error = false, children }) {
  if (!children) return null;
  return (
    <p
      role={error ? 'alert' : 'status'}
      className={error ? 'text-sm text-rose-200' : 'text-sm text-accent'}
    >
      {children}
    </p>
  );
}

export function Fields({ rows, values, prefix = '', disabled, children }) {
  return (
    <fieldset disabled={disabled} className="grid gap-4 sm:grid-cols-2">
      {rows.map(([name, label, config = {}]) => {
        const { key = name, ...props } = config;
        return (
          <Field
            key={key}
            id={prefix + name}
            name={name}
            label={label}
            required
            defaultValue={props.value === undefined ? values[name] : undefined}
            {...props}
          />
        );
      })}
      {children}
    </fieldset>
  );
}

export function Progress({ label, value, max, margin = '' }) {
  const track = 'block h-2 w-full overflow-hidden rounded-full bg-raised';
  const fill =
    '[&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-raised [&::-webkit-progress-value]:bg-accent';
  return (
    <progress
      aria-label={label}
      value={value}
      max={max}
      className={[track, fill, margin].join(' ')}
    />
  );
}
