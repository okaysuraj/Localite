import { Text } from 'react-native';
import { getEventMedia, getEventById } from '../../services/api';
import { selectAndUpload } from '../../services/media';
import { useAction, useResource } from '../../hooks/useResource';
import { Action, Card, Heading, Page, ResourceState, formatDate, ui } from '../../components/ui/Screen';
import { MediaImage } from '../../components/MediaImage';
export default function MediaViewerScreen({ route }) {
  const eventId = route.params?.eventId;
  const action = useAction();
  const resource = useResource(async () => {
    if (!eventId) throw new Error('Choose an event to see its memories.');
    const [event, media] = await Promise.all([getEventById(eventId), getEventMedia(eventId)]); return { event, media };
  }, [eventId]);
  const add = async () => {
    const result = await action.run(() => selectAndUpload({ purpose: 'event', eventId }));
    if (result.ok && result.value) await resource.reload();
  };
  return <Page title="Shared memories" refresh={resource.reload} loading={resource.loading}>
    <Text style={ui.muted}>The organizer and checked-in attendees can add photos.</Text>
    <Action title="Add a photo" busy={action.busy} onPress={add} />
    <ResourceState resource={resource}>
      <Heading>{resource.data?.event.title}</Heading>
      {resource.data?.media.length === 0 ? <Text style={ui.muted}>No photos have been shared yet.</Text> : null}
      {resource.data?.media.map(item => <Card key={item.id}><MediaImage uri={item.mediaUrl} style={{ height: 280, width: '100%', borderRadius: 12 }} resizeMode="cover" />
        <Text style={ui.caption}>{item.uploader?.username} · {formatDate(item.uploadedAt)}</Text></Card>)}
    </ResourceState>
  </Page>;
}
