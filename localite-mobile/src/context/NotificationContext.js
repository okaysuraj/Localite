import { createContext, useContext, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useAuth } from './AuthContext';
import { enablePush, notificationListeners } from '../services/push';

const NotificationContext = createContext(null);
export const useNotifications = () => useContext(NotificationContext);
export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [enabled, setEnabled] = useState(false);
  const [target, setTarget] = useState(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    let removeListeners;
    if (!user?.id || Platform.OS !== 'android') { setEnabled(false); return; }
    const register = async () => {
      try { const result = await enablePush(false); if (active) setEnabled(result); } catch { if (active) setEnabled(false); }
    };
    void register();
    notificationListeners(response => {
      if (!active) return;
      const data = response.notification.request.content.data;
      if (['DirectMessage', 'EventDetail', 'MessagesInbox', 'SafetyCenter'].includes(data.route)) setTarget(data);
      else setTarget({ route: 'Notifications' });
    }, () => { if (active) setRevision(current => current + 1); })
      .then(remove => { if (active) removeListeners = remove; else remove(); }).catch(() => {});
    const foreground = AppState.addEventListener('change', state => { if (state === 'active') void register(); });
    return () => { active = false; removeListeners?.(); foreground.remove(); setTarget(null); };
  }, [user?.id]);
  const requestPermission = async () => { const result = await enablePush(true); setEnabled(result); return result; };
  return <NotificationContext.Provider value={{ enabled, requestPermission, target, clearTarget: () => setTarget(null), revision }}>
    {children}
  </NotificationContext.Provider>;
}
