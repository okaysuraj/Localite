import { Image } from 'react-native';
import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config';

export function useMediaSource(uri) {
  const { user } = useAuth();
  // Never forward an identity token to Google photos or any external image host.
  return useMemo(() => uri ? { uri, ...(uri.startsWith(API_URL + '/media/') && user?.token ? { headers: { Authorization: `Bearer ${user.token}` } } : {}) } : undefined, [uri, user?.token]);
}
export function MediaImage({ uri, ...props }) {
  const source = useMediaSource(uri);
  return source ? <Image {...props} source={source} /> : null;
}
