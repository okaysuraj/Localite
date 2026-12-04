import { Text } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { getMyEvents, getUserAnalytics } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Action, Card, EventCard, Heading, Page, ResourceState, ui } from '../../components/ui/Screen';
export default function OrganizerDashboardScreen({ navigation }) {
  const { user } = useAuth();
  const resource = useResource(async () => {
    const [events, analytics] = await Promise.all([getMyEvents(), getUserAnalytics()]); return { events, analytics };
  }, [user?.id]);
  return <Page title="Organizer dashboard" refresh={resource.reload} loading={resource.loading}>
    <ResourceState resource={resource}>
      <Card><Heading>{resource.data?.events.length ?? 0} gatherings hosted</Heading>
        <Text style={ui.muted}>{resource.data?.analytics.totalAttendees ?? 0} attendees · {resource.data?.analytics.upcomingEventsCount ?? 0} upcoming</Text>
        <Text style={ui.muted}>{user?.reviewCount ? `${user.averageRating?.toFixed(1)} / 5 from ${user.reviewCount} reviews` : 'No reviews yet'}</Text>
        <Text style={ui.caption}>Paid booking and revenue collection are unavailable.</Text></Card>
      <Action title="Create a gathering" onPress={() => navigation.navigate('CreateEvent')} />
      {resource.data?.events.map(event => <EventCard key={event.id} event={event} onPress={() => navigation.navigate('EventDetail', { eventId: event.id })} />)}
    </ResourceState>
  </Page>;
}
