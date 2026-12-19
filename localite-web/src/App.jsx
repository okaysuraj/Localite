import { BrowserRouter as Router } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WebSocketProvider } from './context/WebSocketContext';
import { NotificationProvider } from './context/NotificationContext';
import { Layout } from './components/Layout';
import AppRoutes from './AppRoutes';

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <WebSocketProvider>
          <NotificationProvider>
            <Layout>
              <AppRoutes />
            </Layout>
          </NotificationProvider>
        </WebSocketProvider>
      </AuthProvider>
    </Router>
  );
}
