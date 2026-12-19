import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getNotifications } from '../services/api';
import { useAuth } from './AuthContext';
import { useWebSocket } from './WebSocketContext';

const NotificationContext = createContext({ unreadCount: 0, refreshUnread: () => {} });
// eslint-disable-next-line react-refresh/only-export-components
export const useNotifications = () => useContext(NotificationContext);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const ws = useWebSocket();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnread = useCallback(async () => {
    if (!user?.id) {
      setUnreadCount(0);
      return;
    }
    try {
      const list = await getNotifications();
      setUnreadCount(Array.isArray(list) ? list.filter((n) => !n.read && !n.isRead).length : 0);
    } catch {
      // Non-blocking badge refresh
    }
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      queueMicrotask(() => {
        if (active) setUnreadCount(0);
      });
      return () => {
        active = false;
      };
    }
    getNotifications()
      .then((list) => {
        if (active) {
          setUnreadCount(Array.isArray(list) ? list.filter((n) => !n.read && !n.isRead).length : 0);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!ws?.stompClient || !ws.isConnected || !user?.id) return;
    const sub = ws.stompClient.subscribe('/user/queue/notifications', () => {
      setUnreadCount((c) => c + 1);
    });
    return () => {
      try {
        sub.unsubscribe();
      } catch {
        // Already closed
      }
    };
  }, [ws?.stompClient, ws?.isConnected, user?.id]);

  return (
    <NotificationContext.Provider value={{ unreadCount, setUnreadCount, refreshUnread }}>
      {children}
    </NotificationContext.Provider>
  );
}
