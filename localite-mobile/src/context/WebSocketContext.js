import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import { Platform } from 'react-native';
import SockJS from 'sockjs-client';
import 'fast-text-encoding';
import { auth } from '../firebase';
import { WS_URL } from '../config';
import { useAuth } from './AuthContext';

const WebSocketContext = createContext(null);
export const useWebSocket = () => useContext(WebSocketContext);
export function WebSocketProvider({ children }) {
  const { user } = useAuth();
  const [stompClient, setStompClient] = useState(null);
  const [isConnected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0);
  useEffect(() => {
    const session = ++generation.current;
    setConnected(false); setError('');
    if (!user?.id || !auth.currentUser?.emailVerified) { setStompClient(null); return; }
    let refreshTimer;
    const client = new Client({
      webSocketFactory: () => Platform.OS === 'web' ? new SockJS(WS_URL) : new WebSocket(WS_URL.replace(/^http/, 'ws')),
      reconnectDelay: 5000, heartbeatIncoming: 10000, heartbeatOutgoing: 10000,
      forceBinaryWSFrames: true, appendMissingNULLonIncoming: true,
      beforeConnect: async () => {
        if (session !== generation.current || auth.currentUser?.uid !== user.uid) throw new Error('Session changed.');
        client.connectHeaders = { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` };
      },
      onConnect: () => { if (session === generation.current) {
        setConnected(true); setError(''); clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => { void client.deactivate().then(() => { if (session === generation.current) client.activate(); }); }, 50 * 60 * 1000);
      } },
      onWebSocketClose: () => { if (session === generation.current) setConnected(false); },
      onStompError: () => { if (session === generation.current) { setConnected(false); setError('Live updates are reconnecting.'); } },
    });
    setStompClient(client); client.activate();
    return () => { clearTimeout(refreshTimer); generation.current++; setConnected(false); void client.deactivate(); };
  }, [user?.id, user?.uid]);
  return <WebSocketContext.Provider value={{ stompClient, isConnected, error }}>{children}</WebSocketContext.Provider>;
}
