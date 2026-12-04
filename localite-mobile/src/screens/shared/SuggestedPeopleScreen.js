import { Text, TouchableOpacity, View } from 'react-native';
import { getSuggestedPartners } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Action, Card, Page, PersonAvatar, ResourceState, ui } from '../../components/ui/Screen';
export default function SuggestedPeopleScreen({ navigation }) {
  const resource = useResource(getSuggestedPartners);
  return <Page title="Suggested partners" refresh={resource.reload} loading={resource.loading}>
    <ResourceState resource={resource} empty={resource.data?.length === 0 ? { title: 'No suggestions yet', detail: 'Add your interests and neighborhood to improve suggestions.' } : null}>
      {resource.data?.map(person => <Card key={person.id}><View style={ui.row}><PersonAvatar user={person} /><View style={{ flex: 1 }}>
        <Text style={ui.heading}>{person.username}</Text><Text style={ui.muted}>{person.neighborhood || person.sportsInterests}</Text></View></View>
        <Action secondary title="View profile" onPress={() => navigation.navigate('PublicProfile', { userId: person.id })} /></Card>)}
    </ResourceState>
  </Page>;
}
