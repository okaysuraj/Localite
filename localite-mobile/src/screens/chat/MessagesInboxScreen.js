import { Touch } from '../../components/ui/Touch';
import SegmentedControl from '../../components/ui/SegmentedControl';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useWebSocket } from '../../context/WebSocketContext';
import { useNotifications } from '../../context/NotificationContext';
import { useAction, useResource } from '../../hooks/useResource';
import { acceptConnection, declineConnection, getConversations, getPendingConnections } from '../../services/api';
import { Action, Card, SearchField, IconButton, Page, PersonAvatar, ResourceState, ui } from '../../components/ui/Screen';

export default function MessagesInboxScreen({ navigation }) {
  const [tab, setTab] = useState('messages');
  const [search, setSearch] = useState('');
  const { user } = useAuth();
  const { revision } = useNotifications();
  const { isConnected, stompClient } = useWebSocket();
  const action = useAction();
  const resource = useResource(() => tab === 'messages' ? getConversations() : getPendingConnections(), [tab, user?.id, revision]);
  useEffect(() => {
    if (!isConnected || !stompClient) return;
    const subscriptions = ['/user/queue/messages', '/user/queue/notifications'].map(topic => stompClient.subscribe(topic, () => { void resource.reload(); }));
    return () => subscriptions.forEach(subscription => subscription.unsubscribe());
  }, [isConnected, stompClient, tab]);
  const decide = async (id, accept) => {
    if ((await action.run(() => accept ? acceptConnection(id) : declineConnection(id))).ok) await resource.reload();
  };
  const rows = resource.data?.map(item => tab === 'messages' ? { ...item, peer: item.sender.id === user?.id ? item.receiver : item.sender } : item)
    .filter(item => (item.peer?.username || item.requesterName || '').toLowerCase().includes(search.toLowerCase()));
  return <Page title="Messages" refresh={resource.reload} loading={resource.loading}
    actions={<IconButton icon="create-outline" label="New conversation" onPress={() => navigation.navigate('NewConversation')} />}>
    <SegmentedControl label="Inbox" value={tab} onChange={setTab} options={[{ value: 'messages', label: 'Messages' }, { value: 'requests', label: 'Requests' }]} />
    <SearchField label="Search your inbox" value={search} onChangeText={setSearch} placeholder="Name" />
    <ResourceState resource={resource} empty={rows?.length === 0 ? { title: tab === 'messages' ? 'Say hello' : 'No pending requests',
      detail: tab === 'messages' ? 'Start a conversation with someone in your community.' : 'Connection requests will appear here.' } : null}>
      {rows?.map(item => tab === 'messages' ? <Touch key={item.id} accessibilityRole="button"
        onPress={() => navigation.navigate('DirectMessage', { user: item.peer })}><Card><View style={ui.row}>
          <PersonAvatar user={item.peer} /><View style={{ flex: 1 }}><Text style={ui.heading}>{item.peer.username}</Text>
            <Text numberOfLines={1} style={ui.muted}>{item.content}</Text></View>
          <Text style={ui.caption}>{new Date(item.sentAt).toLocaleDateString()}</Text></View></Card></Touch> :
        <Card key={item.connectionId}><Text style={ui.heading}>{item.requesterName}</Text><Text style={ui.muted}>Wants to connect with you</Text>
          <View style={ui.row}><Action title="Accept" busy={action.busy} onPress={() => decide(item.connectionId, true)} />
            <Action secondary title="Decline" busy={action.busy} onPress={() => decide(item.connectionId, false)} /></View></Card>)}
    </ResourceState>
  </Page>;
}
