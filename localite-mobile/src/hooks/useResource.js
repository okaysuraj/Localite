import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

export function useResource(loader, dependencies = [], initial = null) {
  const source = useRef(loader);
  source.current = loader;
  const version = useRef(0);
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    const current = ++version.current;
    setLoading(true); setError('');
    try {
      const next = await source.current();
      if (version.current === current) setData(next);
    } catch (failure) {
      if (version.current === current) setError(failure.message);
    } finally {
      if (version.current === current) setLoading(false);
    }
  }, dependencies);
  useFocusEffect(useCallback(() => {
    void reload();
    return () => { version.current++; };
  }, [reload]));
  return { data, setData, loading, error, reload };
}

export function useAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = async (operation) => {
    if (running.current) return { ok: false };
    running.current = true; setBusy(true);
    try { return { ok: true, value: await operation() }; }
    catch (error) { Alert.alert('Could not complete action', error.message); return { ok: false, error }; }
    finally { running.current = false; setBusy(false); }
  };
  return { busy, run };
}
