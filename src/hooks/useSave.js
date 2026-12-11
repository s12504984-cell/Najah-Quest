import { useRef, useState } from 'react';

export function useSave() {
  const [state, setState] = useState({});
  const saving = useRef(false);

  async function run(task, onError) {
    if (saving.current) return;
    saving.current = true;
    setState({ pending: true });
    try {
      setState({ result: (await task()) ?? true });
    } catch {
      setState({ error: true });
      onError?.();
    } finally {
      saving.current = false;
    }
  }

  return { ...state, run, clear: () => setState({}) };
}
