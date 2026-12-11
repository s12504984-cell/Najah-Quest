import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../services/apiClient.js';
import * as services from '../services/resources.js';

const idle = { data: null, status: 'idle', error: null };
const loading = { data: null, status: 'loading', error: null };

export function useResource(
  collection,
  { id = null, filters = {}, enabled = true } = {},
) {
  const filterKey = JSON.stringify(
    Object.fromEntries(Object.entries(filters).sort()),
  );
  const key = JSON.stringify([collection, id, filterKey]);
  const [state, setState] = useState(idle);
  const active = useRef(null);

  const reload = useCallback(() => {
    if (!enabled || active.current?.key !== key) return Promise.resolve(idle);
    return active.current.load();
  }, [enabled, key]);

  useEffect(() => {
    if (!enabled) return;
    let request;
    const source = services[collection];
    const query = JSON.parse(filterKey);

    function load(afterWrite = false) {
      if (request && !afterWrite) return request.promise;
      request?.controller.abort();
      const controller = new AbortController();
      setState((previous) => ({
        ...loading,
        key,
        data: previous.key === key ? previous.data : null,
      }));

      async function read() {
        try {
          if (!source || (id === null && !source.list))
            throw new ApiError('VALIDATION');
          const options = { signal: controller.signal };
          const data =
            id === null
              ? await source.list(query, options)
              : await source.get(id, options);
          if (controller.signal.aborted) return idle;
          const status =
            Array.isArray(data) && !data.length ? 'empty' : 'ready';
          const result = { data, status, error: null };
          setState({ ...result, key });
          return result;
        } catch (error) {
          if (controller.signal.aborted) return idle;
          setState((previous) => ({
            ...previous,
            key,
            status: 'error',
            error,
          }));
          return { data: null, status: 'error', error };
        }
      }

      const promise = read().finally(() => {
        if (request?.controller === controller) request = null;
      });
      request = { controller, promise };
      return promise;
    }

    active.current = { key, load };
    void load();
    // القراءة بعد الحفظ تلغي أي طلب بدأ قبل التعديل.
    const unsubscribe = services.subscribeResourceChanges((changed) => {
      if (changed === collection) void load(true);
    });
    return () => {
      request?.controller.abort();
      active.current = null;
      unsubscribe();
    };
  }, [collection, enabled, filterKey, id, key]);

  const current = !enabled ? idle : state.key === key ? state : loading;
  return {
    data: current.data,
    status: current.status,
    error: current.error,
    reload,
  };
}
