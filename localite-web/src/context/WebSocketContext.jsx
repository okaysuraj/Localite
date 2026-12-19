import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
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
    const gen = generation;
    const session = ++gen.current;
    if (!user?.id || !auth.currentUser?.emailVerified) {
      queueMicrotask(() => {
        if (session === gen.current) {
          setConnected(false);
          setError('');
          setStompClient(null);
        }
      });
      return () => {
        gen.current++;
      };
    }

    let refreshTimer;
    const client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      beforeConnect: async () => {
        if (session !== gen.current || auth.currentUser?.uid !== user.uid) {
          throw new Error('Session changed.');
        }
        client.connectHeaders = {
          Authorization: `Bearer ${await auth.currentUser.getIdToken()}`,
        };
      },
      onConnect: () => {
        if (session !== gen.current) return;
        setConnected(true);
        setError('');
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => {
          void client.deactivate().then(() => {
            if (session === gen.current) client.activate();
          });
        }, 50 * 60 * 1000);
      },
      onWebSocketClose: () => {
        if (session === gen.current) setConnected(false);
      },
      onStompError: () => {
        if (session === gen.current) {
          setConnected(false);
          setError('Live updates are reconnecting.');
        }
      },
    });

    queueMicrotask(() => {
      if (session === gen.current) {
        setConnected(false);
        setError('');
        setStompClient(client);
      }
    });
    client.activate();

    return () => {
      clearTimeout(refreshTimer);
      gen.current++;
      void client.deactivate();
    };
  }, [user?.id, user?.uid]);

  return (
    <WebSocketContext.Provider value={{ stompClient, isConnected, error }}>
      {children}
    </WebSocketContext.Provider>
  );
}
