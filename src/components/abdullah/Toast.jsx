import { useEffect } from 'react';
export default function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(onDone, 3500);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-accent/40 bg-raised px-4 py-2 text-sm shadow-lg lg:bottom-6"
    >
      {message}
    </div>
  );
}
