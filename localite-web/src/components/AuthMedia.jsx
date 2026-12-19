import { useEffect, useState } from 'react';
import { fetchMediaObjectUrl, isProtectedMediaUrl, resolveMediaUrl } from '../services/media';

export function AuthMedia({ src, alt = '', className = '', fallback = null }) {
  const [resolved, setResolved] = useState(() =>
    isProtectedMediaUrl(src) ? '' : resolveMediaUrl(src),
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!src) {
      queueMicrotask(() => {
        setFailed(false);
        setResolved('');
      });
      return undefined;
    }
    if (!isProtectedMediaUrl(src)) {
      const next = resolveMediaUrl(src);
      queueMicrotask(() => {
        setFailed(false);
        setResolved(next);
      });
      return undefined;
    }
    let objectUrl = '';
    const controller = new AbortController();
    fetchMediaObjectUrl(src, controller.signal)
      .then((url) => {
        objectUrl = url;
        setFailed(false);
        setResolved(url);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setFailed(true);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  if (!src || failed || !resolved) return fallback;
  return <img src={resolved} alt={alt} className={className} onError={() => setFailed(true)} />;
}
