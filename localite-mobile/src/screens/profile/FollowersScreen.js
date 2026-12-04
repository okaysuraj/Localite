import { Text, TouchableOpacity, View } from 'react-native';
import { getFollowers } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Card, Page, PersonAvatar, ResourceState, ui } from '../../components/ui/Screen';
export default function FollowersScreen({ navigation, route }) {
  const { userId, following = false } = route.params || {};
  const resource = useResource(() => getFollowers(userId, following), [userId, following]);
  return <Page title={following ? 'Following' : 'Followers'} refresh={resource.reload} loading={resource.loading}>
    <ResourceState resource={resource} empty={resource.data?.length === 0 ? { title: following ? 'Not following anyone yet' : 'No followers yet' } : null}>
      {resource.data?.map(user => <TouchableOpacity key={user.id} onPress={() => navigation.push('PublicProfile', { userId: user.id })}>
        <Card><View style={ui.row}><PersonAvatar user={user} /><Text style={ui.heading}>{user.username}</Text></View></Card>
      </TouchableOpacity>)}
    </ResourceState>
  </Page>;
}
