import { auth } from '../firebase';
import { API_URL } from '../config';
import { request } from '../api/apiClient';

const MAX_BYTES = 10 * 1024 * 1024;

export async function uploadMedia(file, { purpose, eventId, recipientId }) {
  if (!file) throw new Error('Choose a file to upload.');
  if (file.size > MAX_BYTES) throw new Error('Choose a file smaller than 10 MB.');
  const body = new FormData();
  body.append('file', file);
  body.append('purpose', purpose);
  if (eventId) body.append('eventId', String(eventId));
  if (recipientId) body.append('recipientId', String(recipientId));
  return request('/media', {
    method: 'POST',
    data: body,
    timeout: 60000,
  });
}

export function isProtectedMediaUrl(uri) {
  if (!uri || typeof uri !== 'string') return false;
  return uri.startsWith(`${API_URL}/media/`) || uri.startsWith('/api/media/');
}

export function resolveMediaUrl(uri) {
  if (!uri || typeof uri !== 'string') return '';
  if (uri.startsWith('/api/media/')) {
    return `${API_URL}${uri.replace(/^\/api/, '')}`;
  }
  return uri;
}

export async function fetchMediaObjectUrl(uri, signal) {
  const url = resolveMediaUrl(uri);
  const headers = {};
  if (auth.currentUser) {
    headers.Authorization = `Bearer ${await auth.currentUser.getIdToken()}`;
  }
  const res = await fetch(url, { headers, signal });
  if (!res.ok) throw new Error('Could not load media.');
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
