import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Linking, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Touch } from '../../components/ui/Touch';
import { useAuth } from '../../context/AuthContext';
import { useWebSocket } from '../../context/WebSocketContext';
import { useAction, useResource } from '../../hooks/useResource';
import { getDirectMessages, getEventById, getEventMessages, getUser, sendDirectMessage, sendEventMessage } from '../../services/api';
import { selectAndUpload, uploadMedia, discardRecording } from '../../services/media';
import { Action, IconButton, Page, ResourceState, ui, palette } from '../../components/ui/Screen';
import { MediaImage } from '../../components/MediaImage';
import NativeFeatureBoundary from '../../components/NativeFeatureBoundary';

const AudioAttachment = lazy(() => import('../../components/AudioTools').then(module => ({ default: module.AudioAttachment })));
const VoiceRecorder = lazy(() => import('../../components/AudioTools').then(module => ({ default: module.VoiceRecorder })));
function merge(previous, incoming) {
  const unique = new Map([...previous, ...incoming].map(message => [message.id, message]));
  return [...unique.values()].sort((a, b) => a.id - b.id);
}
function MessageBody({ message }) {
  if (message.messageType === 'IMAGE' && message.metadata) return <MediaImage uri={message.metadata} style={{ width: 220, height: 220, borderRadius: 12 }} resizeMode="cover" />;
  if (message.messageType === 'VOICE' && message.metadata) return <NativeFeatureBoundary><Suspense fallback={<ActivityIndicator />}><AudioAttachment uri={message.metadata} /></Suspense></NativeFeatureBoundary>;
  if (message.messageType === 'LOCATION' && message.metadata) {
    const parts = message.metadata.split(',');
    return <Action secondary title="Open shared location" onPress={() => {
      const lat = Number(parts[0]), lng = Number(parts[1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`)
        .catch(() => Alert.alert('Could not open maps', 'Try opening a maps application first.'));
    }} />;
  }
  return <Text selectable style={{ color: palette.ink, fontSize: 16, lineHeight: 23 }}>{message.content}</Text>;
}
export default function ConversationScreen({ route, navigation }) {
  const group = ['Chat', 'EventGroupChat'].includes(route.name);
  const eventId = route.params?.eventId || route.params?.event?.id;
  const peer = route.params?.user || route.params?.recipient;
  const userId = peer?.id || route.params?.userId;
  const id = group ? eventId : userId;
  const { user } = useAuth();
  const { stompClient, isConnected } = useWebSocket();
  const action = useAction();
  const [draft, setDraft] = useState('');
  const [recording, setRecording] = useState(false);
  const [attachments, setAttachments] = useState(false);
  const [hasOlder, setHasOlder] = useState(false);
  const arriving = useRef([]);
  const resource = useResource(async () => {
    if (!id) throw new Error(group ? 'Choose an event to open its chat.' : 'Choose a member to start a conversation.');
    const [subject, history] = await Promise.all([group ? getEventById(id) : peer || getUser(id), group ? getEventMessages(id) : getDirectMessages(id)]);
    setHasOlder(history.length === 50);
    return { subject, messages: merge(history, arriving.current) };
  }, [id, group, user?.id]);
  const addMessages = (next) => {
    arriving.current = merge(arriving.current, next);
    resource.setData(current => current ? { ...current, messages: merge(current.messages, next) } : current);
  };
  useEffect(() => { arriving.current = []; setDraft(''); setRecording(false); }, [id, group]);
  useEffect(() => {
    if (!isConnected || !stompClient || !id) return;
    const subscription = stompClient.subscribe(group ? `/topic/events/${id}` : '/user/queue/messages', frame => {
      try {
        const message = JSON.parse(frame.body);
        if (group || (message.sender?.id === Number(id) && message.receiver?.id === user.id) ||
          (message.sender?.id === user.id && message.receiver?.id === Number(id))) addMessages([message]);
      } catch { /* Malformed frames never replace the conversation history. */ }
    });
    void resource.reload();
    return () => subscription.unsubscribe();
  }, [isConnected, stompClient, id, group, user?.id]);
  const send = (payload) => group ? sendEventMessage(id, payload) : sendDirectMessage(id, payload);
  const text = async () => {
    const content = draft.trim(); if (!content) return;
    const result = await action.run(() => send({ content, messageType: 'TEXT' }));
    if (result.ok) { addMessages([result.value]); setDraft(current => current.trim() === content ? '' : current); }
  };
  const photo = () => action.run(async () => {
    const file = await selectAndUpload(group ? { purpose: 'group', eventId: id } : { purpose: 'direct', recipientId: id });
    if (file) addMessages([await send({ content: 'Photo', messageType: 'IMAGE', metadata: file.url })]);
  });
  const shareLocation = () => Alert.alert('Share your current location?', 'Only this conversation will receive the location you send.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Share location', onPress: () => action.run(async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new Error('Allow location access to share your position.');
      const result = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const latitude = user.preciseLocation ? result.coords.latitude : Number(result.coords.latitude.toFixed(2));
      const longitude = user.preciseLocation ? result.coords.longitude : Number(result.coords.longitude.toFixed(2));
      addMessages([await send({ content: 'Shared location', messageType: 'LOCATION', metadata: `${latitude},${longitude}` })]);
    }) },
  ]);
  const voice = async asset => {
    const result = await action.run(async () => {
      const file = await uploadMedia(asset, group ? { purpose: 'groupVoice', eventId: id } : { purpose: 'voice', recipientId: id });
      return send({ content: 'Voice note', messageType: 'VOICE', metadata: file.url });
    });
    if (result.ok) { addMessages([result.value]); setRecording(false); await discardRecording(asset.uri).catch(() => {}); }
  };
  const older = () => action.run(async () => {
    const before = resource.data.messages[0]?.id;
    const history = await (group ? getEventMessages(id, before) : getDirectMessages(id, before));
    addMessages(history); setHasOlder(history.length === 50);
  });
  return <Page title={resource.data?.subject?.title || resource.data?.subject?.username || (group ? 'Event chat' : 'Conversation')} scroll={false}
    actions={resource.data ? <IconButton icon={group ? 'people-outline' : 'person-circle-outline'} label={group ? 'Event attendees' : 'View member profile'}
      onPress={() => navigation.navigate(group ? 'EventParticipants' : 'PublicProfile', group ? { eventId: id } : { userId: id })} /> : null}>
    <ResourceState resource={resource}>
      {resource.data ? <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {!isConnected ? <Text accessibilityLiveRegion="polite" style={styles.connection}>Reconnecting… You can still send messages.</Text> : null}
        <FlatList data={[...resource.data.messages].reverse()} inverted keyExtractor={message => String(message.id)}
          keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          ListEmptyComponent={<View style={{ transform: [{ scaleY: -1 }], alignItems: 'center', padding: 32, gap: 12 }}>
            <Ionicons accessible={false} name="chatbubbles-outline" size={34} color={palette.green} />
            <Text style={[ui.heading, { textAlign: 'center' }]}>Start with a hello.</Text>
            <Text style={[ui.muted, { textAlign: 'center' }]}>A little conversation goes a long way.</Text>
          </View>}
          ListFooterComponent={hasOlder ? <Action secondary title="Earlier messages" busy={action.busy} onPress={older} /> : null}
          renderItem={({ item }) => {
            const mine = (group ? item.senderId : item.sender?.id) === user?.id;
            return <View style={[styles.bubble, mine ? styles.outgoing : styles.incoming]}>
              {group && !mine ? <Text style={[ui.eyebrow, { marginBottom: 5 }]}>{item.sender}</Text> : null}
              <MessageBody message={item} />
              <Text style={styles.timestamp}>{new Date(item.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
            </View>;
          }} />
        {recording ? <NativeFeatureBoundary onClose={() => setRecording(false)}><Suspense fallback={<ActivityIndicator />}>
          <VoiceRecorder busy={action.busy} onSend={voice} onCancel={() => setRecording(false)} />
        </Suspense></NativeFeatureBoundary> : <View style={styles.composer}>
          {attachments ? <View style={styles.attachments}>
            {[
              ['camera-outline', 'Photo', () => { setAttachments(false); void photo(); }],
              ['location-outline', 'Location', () => { setAttachments(false); shareLocation(); }],
              ['mic-outline', 'Voice note', () => { setAttachments(false); setRecording(true); }],
            ].map(([icon, label, onPress]) => <Touch key={icon} accessibilityLabel={'Send ' + label.toLowerCase()} onPress={onPress} disabled={action.busy} style={styles.attachment}>
              <View style={styles.attachmentIcon}><Ionicons accessible={false} name={icon} size={24} color={palette.green} /></View>
              <Text style={ui.caption}>{label}</Text>
            </Touch>)}
          </View> : null}
          <View style={[ui.row, { gap: 6, alignItems: 'flex-end' }]}>
            <IconButton icon={attachments ? 'close' : 'add'} label={attachments ? 'Close attachments' : 'Add an attachment'} disabled={action.busy}
              onPress={() => setAttachments(value => !value)} style={{ backgroundColor: palette.bg }} />
            <TextInput accessibilityLabel="Message" value={draft} onChangeText={setDraft} multiline maxLength={4000}
              placeholder="Message" selectionColor={palette.green} placeholderTextColor={palette.muted} style={styles.messageInput} />
            {draft.trim() ? <Touch accessibilityLabel="Send message" accessibilityState={{ disabled: action.busy, busy: action.busy }}
              disabled={action.busy} onPress={text} style={styles.send}>
              {action.busy ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons accessible={false} name="arrow-up" size={24} color="#fff" />}
            </Touch> : <IconButton icon="mic-outline" label="Record a voice note" onPress={() => setRecording(true)} disabled={action.busy} />}
          </View>
        </View>}
      </KeyboardAvoidingView> : null}
    </ResourceState>
  </Page>;
}
const styles = StyleSheet.create({
  connection: { color: palette.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', paddingVertical: 8, paddingHorizontal: 16 },
  bubble: { maxWidth: '87%', borderRadius: 22, borderCurve: 'continuous', padding: 13, marginVertical: 4, gap: 5 },
  outgoing: { alignSelf: 'flex-end', backgroundColor: '#DCEFE2', borderBottomRightRadius: 7 },
  incoming: { alignSelf: 'flex-start', backgroundColor: '#fff', borderBottomLeftRadius: 7 },
  timestamp: { color: palette.muted, fontSize: 10, lineHeight: 14, alignSelf: 'flex-end', marginTop: 2 },
  composer: { paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff', borderTopColor: palette.line, borderTopWidth: StyleSheet.hairlineWidth },
  messageInput: { flex: 1, minHeight: 44, maxHeight: 130, borderRadius: 22, backgroundColor: palette.bg, paddingHorizontal: 16, paddingVertical: 11, color: palette.ink, fontSize: 16, lineHeight: 22 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: palette.green, alignItems: 'center', justifyContent: 'center' },
  attachments: { flexDirection: 'row', paddingBottom: 16, paddingTop: 8, gap: 12 },
  attachment: { flex: 1, alignItems: 'center', gap: 7, padding: 8 },
  attachmentIcon: { width: 50, height: 50, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.soft },
});
