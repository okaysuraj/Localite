import { Touch } from '../../components/ui/Touch';
import SegmentedControl from '../../components/ui/SegmentedControl';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useWebSocket } from '../../context/WebSocketContext';
import { useNotifications } from '../../context/NotificationContext';
import { getNotifications, markNotificationAsRead } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { Action, Card, IconButton, Page, ResourceState, formatDate, ui } from '../../components/ui/Screen';
export default function NotificationsScreen({ navigation }) {
  const [filter, setFilter] = useState('all');
  const notifications = useNotifications();
  const { stompClient, isConnected } = useWebSocket();
  const action = useAction();
  const resource = useResource(getNotifications, [notifications.revision]);
  useEffect(() => {
    if (!isConnected || !stompClient) return;
    const subscription = stompClient.subscribe('/user/queue/notifications', () => { void resource.reload(); });
    return () => subscription.unsubscribe();
  }, [isConnected, stompClient]);
  const rows = resource.data?.filter(item => filter === 'all' || !item.read);
  const open = async item => {
    if (!(await action.run(() => markNotificationAsRead(item.id))).ok) return;
    resource.setData(current => current.map(row => row.id === item.id ? { ...row, read: true } : row));
    if (item.route === 'EventDetail' && item.targetId) navigation.navigate('EventDetail', { eventId: item.targetId });
    else if (item.route === 'DirectMessage' && item.targetId) navigation.navigate('DirectMessage', { userId: item.targetId });
    else if (item.type === 'CHAT' || item.type === 'CONNECTION') navigation.navigate('MessagesInbox');
    else if (item.type === 'SAFETY') navigation.navigate('SafetyCenter');
  };
  return <Page title="Notifications" refresh={resource.reload} loading={resource.loading}
    actions={<IconButton icon="settings-outline" label="Notification preferences" onPress={() => navigation.navigate('NotificationSettings')} />}>
    {!notifications.enabled ? <Action secondary title="Enable phone notifications" busy={action.busy} onPress={() => action.run(notifications.requestPermission)} /> : null}
    <SegmentedControl label="Notification filter" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All updates' }, { value: 'unread', label: 'Unread' }]} />
    <ResourceState resource={resource} empty={rows?.length === 0 ? { title: 'You are all caught up', detail: 'Your real account updates will appear here.' } : null}>
      {rows?.map(item => <Touch key={item.id} disabled={action.busy} accessibilityRole="button" onPress={() => open(item)}>
        <Card style={item.read ? undefined : { backgroundColor: '#E5F1E9' }}><Text style={ui.eyebrow}>{item.type}</Text>
          <Text style={ui.muted}>{item.message}</Text><Text style={ui.caption}>{formatDate(item.createdAt)}</Text></Card></Touch>)}
    </ResourceState>
  </Page>;
}
