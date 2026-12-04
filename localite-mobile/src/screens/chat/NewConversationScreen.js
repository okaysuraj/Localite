import { Touch } from '../../components/ui/Touch';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { getUsers } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Card, SearchField, Page, PersonAvatar, ResourceState, ui } from '../../components/ui/Screen';

export default function NewConversationScreen({ navigation }) {
  const [query, setQuery] = useState('');
  const resource = useResource(getUsers);
  const users = resource.data?.filter(user => user.username?.toLowerCase().includes(query.toLowerCase()));
  return <Page title="New conversation" subtitle="Choose someone from your community.">
    <SearchField label="Search members" value={query} onChangeText={setQuery} placeholder="Name" autoFocus />
    <ResourceState resource={resource} empty={users?.length === 0 ? { title: 'No members found' } : null}>
      {users?.map(user => <Touch key={user.id} accessibilityRole="button" accessibilityLabel={`Message ${user.username}`}
        onPress={() => navigation.replace('DirectMessage', { user })}><Card><View style={ui.row}><PersonAvatar user={user} />
          <View><Text style={ui.heading}>{user.username}</Text><Text style={ui.muted}>{user.neighborhood || 'Localite member'}</Text></View>
        </View></Card></Touch>)}
    </ResourceState>
  </Page>;
}
