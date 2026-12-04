import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { getUsers, sendConnectionRequest } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { Action, Card, IconButton, Page, PersonAvatar, ResourceState, SearchField, SectionHeader, ui, palette } from '../../components/ui/Screen';
import { Touch } from '../../components/ui/Touch';

export default function PeopleDiscoveryScreen({ navigation }) {
  const [query, setQuery] = useState('');
  const [sent, setSent] = useState([]);
  const resource = useResource(getUsers);
  const action = useAction();
  const users = resource.data?.filter(user => [user.username, user.neighborhood, user.sportsInterests, user.interests]
    .some(value => value?.toLowerCase().includes(query.toLowerCase())));
  const connect = async user => {
    const result = await action.run(() => sendConnectionRequest(user.id));
    if (result.ok) setSent(current => [...current, user.id]);
  };
  return <Page title="Find your people." subtitle="A familiar interest can be the start of something good." refresh={resource.reload} loading={resource.loading}
    actions={<IconButton icon="chatbubbles-outline" label="Messages and requests" onPress={() => navigation.navigate('MessagesInbox')} />}>
    <SearchField label="Find people" value={query} onChangeText={setQuery} placeholder="Name, interest or neighborhood" />
    <Touch onPress={() => navigation.navigate('FindPlayers')} style={styles.suggestion}>
      <View style={styles.suggestionIcon}><Ionicons accessible={false} name="tennisball-outline" size={24} color={palette.green} /></View>
      <View style={{ flex: 1, gap: 4 }}><Text style={styles.name}>Find your next teammate</Text><Text style={ui.caption}>Suggested sports partners</Text></View>
      <Ionicons accessible={false} name="chevron-forward" size={18} color={palette.green} />
    </Touch>
    <SectionHeader title="Around your community" />
    <ResourceState resource={resource} empty={users?.length === 0 ? { title: 'No members found', detail: 'Try another name or interest.', icon: 'people-outline' } : null}>
      {users?.map(user => <Card key={user.id}>
        <Touch accessibilityLabel={'View ' + user.username + "'s profile"} onPress={() => navigation.navigate('PublicProfile', { userId: user.id })} style={ui.row}>
          <PersonAvatar user={user} size={58} /><View style={{ flex: 1, gap: 5 }}><Text style={styles.name}>{user.username}</Text>
            <Text numberOfLines={2} style={ui.caption}>{user.neighborhood || user.sportsInterests || user.interests || 'Localite member'}</Text></View>
          <Ionicons accessible={false} name="chevron-forward" size={17} color={palette.muted} />
        </Touch>
        {user.bio ? <Text numberOfLines={3} style={ui.muted}>{user.bio}</Text> : null}
        <View style={ui.row}>
          <Action secondary icon={sent.includes(user.id) ? 'checkmark' : 'person-add-outline'} title={sent.includes(user.id) ? 'Requested' : 'Connect'}
            disabled={sent.includes(user.id)} busy={action.busy} onPress={() => connect(user)} style={{ flex: 1, paddingHorizontal: 10 }} />
          <Action title="Message" icon="chatbubble-outline" onPress={() => navigation.navigate('DirectMessage', { user })} style={{ flex: 1, paddingHorizontal: 10 }} />
        </View>
      </Card>)}
    </ResourceState>
  </Page>;
}
const styles = StyleSheet.create({
  name: { color: palette.ink, fontSize: 17, lineHeight: 23, fontWeight: '600', letterSpacing: -0.3 },
  suggestion: { backgroundColor: palette.soft, borderRadius: 22, padding: 18, gap: 12, flexDirection: 'row', alignItems: 'center' },
  suggestionIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: '#fff' },
});
