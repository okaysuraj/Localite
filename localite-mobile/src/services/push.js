import { Platform } from 'react-native';
import { registerDevice, unregisterDevice } from './api';

let currentToken = null;
let notificationsModule;
async function notifications() {
  if (Platform.OS !== 'android') throw new Error('Push delivery is currently configured for Android.');
  try { notificationsModule ||= await import('expo-notifications'); return notificationsModule; }
  catch { throw new Error('Install the new development build to enable notifications.'); }
}
export async function enablePush(requestPermission = true) {
  const api = await notifications();
  await api.setNotificationChannelAsync('localite-updates', { name: 'Localite updates', importance: api.AndroidImportance.HIGH });
  let permission = await api.getPermissionsAsync();
  if (!permission.granted && requestPermission) permission = await api.requestPermissionsAsync();
  if (!permission.granted) {
    if (requestPermission) throw new Error('Notifications are disabled. You can enable them in your phone settings.');
    return false;
  }
  api.setNotificationHandler({ handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }) });
  const token = await api.getDevicePushTokenAsync();
  if (typeof token.data !== 'string') throw new Error('Could not register this device for notifications.');
  await registerDevice(token.data);
  currentToken = token.data;
  return true;
}
export async function unregisterCurrentDevice() {
  if (!currentToken) return;
  const token = currentToken;
  currentToken = null;
  await unregisterDevice(token);
}
export async function notificationListeners(onResponse, onForeground) {
  const api = await notifications();
  const response = api.addNotificationResponseReceivedListener(onResponse);
  const foreground = api.addNotificationReceivedListener(onForeground);
  const token = api.addPushTokenListener(async next => {
    if (typeof next.data === 'string') {
      try { await registerDevice(next.data); currentToken = next.data; } catch { /* Retried on the next foreground session. */ }
    }
  });
  const last = await api.getLastNotificationResponseAsync();
  if (last) { onResponse(last); await api.clearLastNotificationResponseAsync(); }
  return () => { response.remove(); foreground.remove(); token.remove(); };
}
