import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { getCategories, getLeaderboard } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Action, Card, Page, PersonAvatar, ResourceState, ui } from '../../components/ui/Screen';
export default function LeaderboardScreen({ navigation }) {
  const [sport, setSport] = useState('');
  const categories = useResource(getCategories, [], []);
  const resource = useResource(() => getLeaderboard(sport), [sport]);
  return <Page title="Sports leaderboard" refresh={resource.reload} loading={resource.loading}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Action title="All sports" secondary={sport !== ''} onPress={() => setSport('')} />
      {categories.data.map(name => <Action key={name} title={name} secondary={sport !== name} onPress={() => setSport(name)} />)}</View>
    <ResourceState resource={resource} empty={resource.data?.length === 0 ? { title: 'The first result starts the leaderboard', detail: 'Organizers can submit a result from an event?s teams and results page.' } : null}>
      {resource.data?.map((item, index) => <TouchableOpacity key={item.id} onPress={() => navigation.navigate('PublicProfile', { userId: item.userId })}>
        <Card><View style={ui.row}><Text style={ui.heading}>{index + 1}</Text><PersonAvatar user={item} /><View style={{ flex: 1 }}>
          <Text style={ui.heading}>{item.username}</Text><Text style={ui.muted}>{item.sportName} · {item.wins} wins · {item.losses} losses</Text></View>
          <Text style={ui.heading}>{item.points}</Text></View></Card></TouchableOpacity>)}
    </ResourceState>
  </Page>;
}
