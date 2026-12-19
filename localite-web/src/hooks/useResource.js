import { useCallback, useEffect, useRef, useState } from 'react';

export function useResource(loader, deps = [], initial = undefined) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const version = useRef(0);
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  });

  const reload = useCallback(async () => {
    const id = ++version.current;
    setLoading(true);
    setError('');
    try {
      const value = await loaderRef.current();
      if (id === version.current) setData(value);
    } catch (err) {
      if (id === version.current) setError(err?.message || 'Could not load data.');
    } finally {
      if (id === version.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const ref = version;
    const id = ++ref.current;
    Promise.resolve()
      .then(() => {
        if (id !== ref.current) return null;
        setLoading(true);
        setError('');
        return loaderRef.current();
      })
      .then((value) => {
        if (id === ref.current && value !== null) setData(value);
      })
      .catch((err) => {
        if (id === ref.current) setError(err?.message || 'Could not load data.');
      })
      .finally(() => {
        if (id === ref.current) setLoading(false);
      });
    return () => {
      ref.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, setData, loading, error, reload };
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);

  const run = useCallback(async (fn) => {
    if (inFlight.current) return { ok: false, error: new Error('Action already in progress.') };
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      const value = await fn();
      return { ok: true, value };
    } catch (err) {
      const msg = err?.message || 'Something went wrong. Try again.';
      setError(msg);
      return { ok: false, error: err };
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }, []);

  return { busy, error, setError, run };
}
