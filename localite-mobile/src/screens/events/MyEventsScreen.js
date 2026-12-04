import SegmentedControl from '../../components/ui/SegmentedControl';
import { View } from 'react-native';
import { useState } from 'react';
import { getMyEvents } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Page, Action, EventCard, ResourceState, ui } from '../../components/ui/Screen';
export default function MyEventsScreen({ navigation }) {
  const [kind, setKind] = useState('joined');
  const resource = useResource(() => getMyEvents(kind), [kind]);
  return <Page title="My events" refresh={resource.reload} loading={resource.loading}>
    <SegmentedControl label="My events" value={kind} onChange={setKind} options={[{ value: 'joined', label: 'Your plans' }, { value: 'hosted', label: 'Hosting' }]} />
    <ResourceState resource={resource} empty={resource.data?.length === 0 ? {
      title: kind === 'hosted' ? 'Bring people together' : 'Your calendar is open',
      detail: kind === 'hosted' ? 'Create an event to start your own gathering.' : 'Join an event and it will appear here.',
    } : null}>
      {resource.data?.map(event => <EventCard key={event.id} event={event} onPress={() => navigation.navigate('EventDetail', { eventId: event.id })} />)}
    </ResourceState>
    <Action title="Organize an event" icon="add" onPress={() => navigation.navigate('CreateEvent')} />
  </Page>;
}
