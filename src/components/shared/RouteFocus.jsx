import { useEffect } from 'react';
import { useLocation } from 'react-router';

export function RouteFocus() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    function findHeading() {
      const main = document.getElementById('main-content');
      if (!main) return false;
      if (!hash) {
        window.scrollTo(0, 0);
        return true;
      }
      const section = document.getElementById(hash.slice(1));
      if (!section || !main.contains(section)) return false;
      const heading = section.matches('h1,h2,h3')
        ? section
        : (section.querySelector('h1,h2,h3') ?? section);
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start' });
      return true;
    }
    if (findHeading()) return;
    const timeout = window.setTimeout(() => {
      observer.disconnect();
      document
        .querySelector('#main-content h1')
        ?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }, 1600);
    const observer = new MutationObserver(() => {
      if (findHeading()) {
        observer.disconnect();
        window.clearTimeout(timeout);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [pathname, hash]);

  return null;
}
