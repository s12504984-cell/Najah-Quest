import { Link } from 'react-router';

export function SiteFooter({ links = [] }) {
  return (
    <footer className="mt-auto flex flex-wrap items-center gap-4 border-t border-line/60 px-4 py-5 text-sm text-muted">
      <span>رحلة النجاح · مشروع طلابي تجريبي</span>
      {links.map(({ label, href, onActivate }) =>
        href ? (
          <Link key={href} to={href} className="hover:text-accent">
            {label}
          </Link>
        ) : (
          <button
            type="button"
            key={label}
            onClick={onActivate}
            className="hover:text-accent"
          >
            {label}
          </button>
        ),
      )}
    </footer>
  );
}
