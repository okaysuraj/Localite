import { useEffect, useState } from 'react';
import { Linking, Switch, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { getBlockedUsers, getCurrentUser, unblockUser, updateProfile } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { Action, Card, Heading, Page, ResourceState, ui, palette } from '../../components/ui/Screen';
import { GroupedList, SettingRow } from '../../components/ui/GroupedList';
import SegmentedControl from '../../components/ui/SegmentedControl';

export default function PreferencesScreen({ navigation, route }) {
  const privacy = route.name === 'PrivacySettings';
  const { cacheProfile } = useAuth();
  const push = useNotifications();
  const [form, setForm] = useState({});
  const resource = useResource(async () => ({ profile: await getCurrentUser(), blocked: privacy ? await getBlockedUsers() : [] }), [privacy]);
  const action = useAction();
  useEffect(() => {
    if (!resource.data) return;
    const keys = privacy ? ['publicProfile', 'liveActivity', 'preciseLocation'] : ['pushInvitations', 'pushMessages', 'pushLocation', 'safetyAlerts', 'emailDigest'];
    setForm(Object.fromEntries(keys.map(key => [key, resource.data.profile[key]])));
  }, [resource.data, privacy]);
  const change = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const save = async () => {
    if ((await action.run(async () => cacheProfile(await updateProfile(form)))).ok) navigation.goBack();
  };
  const labels = privacy ? [
    ['publicProfile', 'Profile details', 'Show your bio, neighborhood and social links.', 'person-outline'],
    ['liveActivity', 'Community activity', 'Share your activity with your community.', 'pulse-outline'],
    ['preciseLocation', 'Precise location', 'Use your exact position when you choose to share.', 'navigate-outline'],
  ] : [
    ['pushInvitations', 'Invitations', 'Event and connection updates.', 'calendar-outline'],
    ['pushMessages', 'Messages', 'A new conversation, kept close.', 'chatbubble-outline'],
    ['pushLocation', 'Shared locations', 'Location updates from your gatherings.', 'location-outline'],
    ['safetyAlerts', 'Safety alerts', 'Updates from your trusted connections.', 'shield-checkmark-outline'],
  ];
  const unblock = async id => { if ((await action.run(() => unblockUser(id))).ok) await resource.reload(); };
  return <Page title={privacy ? 'Your privacy.' : 'Stay in the loop.'} subtitle={privacy ? 'Your details. Your choices.' : 'Choose the updates that matter to you.'}>
    <ResourceState resource={resource}>
      {!privacy ? <Card><Heading>On this device</Heading><Text style={ui.muted}>{push.enabled ? 'Notifications are enabled on this Android device.' : 'Get updates even when Localite is closed.'}</Text>
        {!push.enabled ? <Action secondary title="Enable notifications" icon="notifications-outline" busy={action.busy} onPress={() => action.run(push.requestPermission)} /> : null}
        <Action secondary title="Open phone settings" icon="open-outline" onPress={() => Linking.openSettings()} /></Card> : null}
      <GroupedList title={privacy ? 'What you share' : 'Push notifications'} footer={privacy ? 'Your name and photo remain visible in conversations. Location sharing uses an approximate position unless you enable precise location.' : undefined}>
        {labels.map(([key, label, detail, icon], index) => <SettingRow key={key} title={label} detail={detail} icon={icon} last={index === labels.length - 1}
          trailing={<Switch accessibilityLabel={label} value={form[key] === true} disabled={action.busy}
            onValueChange={value => change(key, value)} trackColor={{ true: palette.green }} />} />)}
      </GroupedList>
      {!privacy ? <Card><Heading>Email digest</Heading><Text style={ui.muted}>Your preference is saved. Email digests are not being delivered yet.</Text>
        <SegmentedControl value={form.emailDigest} onChange={value => change('emailDigest', value)} options={[
          { value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'never', label: 'Never' },
        ]} /></Card> : <GroupedList title="Blocked members">
        {resource.data?.blocked.length ? resource.data.blocked.map((person, index) => <SettingRow key={person.id} title={person.username}
          last={index === resource.data.blocked.length - 1} trailing={<Action secondary title="Unblock" busy={action.busy} onPress={() => unblock(person.id)} style={{ minHeight: 44, paddingVertical: 10 }} />} />) :
          <View style={{ padding: 20 }}><Text style={ui.muted}>You have not blocked anyone.</Text></View>}
      </GroupedList>}
      <Action title="Save preferences" icon="checkmark" busy={action.busy} onPress={save} />
    </ResourceState>
  </Page>;
}
