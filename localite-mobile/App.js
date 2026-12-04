import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { AuthProvider } from './src/context/AuthContext';
import { WebSocketProvider } from './src/context/WebSocketContext';
import { NotificationProvider } from './src/context/NotificationContext';
import { MotionProvider } from './src/components/ui/Touch';

export default function App() {
  return <SafeAreaProvider initialMetrics={initialWindowMetrics}>
    <MotionProvider>
      <AuthProvider>
        <WebSocketProvider>
          <NotificationProvider><AppNavigator /></NotificationProvider>
        </WebSocketProvider>
      </AuthProvider>
    </MotionProvider>
  </SafeAreaProvider>;
}
