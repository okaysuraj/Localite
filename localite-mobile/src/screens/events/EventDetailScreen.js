import { Alert, Share, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../../context/AuthContext';
import { useAction, useResource } from '../../hooks/useResource';
import { getEventById, getTicket, rsvpToEvent, cancelRsvp, deleteEvent } from '../../services/api';
import { Action, Card, Heading, IconButton, Page, PersonAvatar, ResourceState, SectionHeader, formatDate, ui, palette } from '../../components/ui/Screen';
import { GroupedList, SettingRow } from '../../components/ui/GroupedList';
import { MediaImage } from '../../components/MediaImage';
import { colors } from '../../theme';

export default function EventDetailScreen({ route, navigation }) {
  const eventId = route.params?.eventId || route.params?.event?.id;
  const { user } = useAuth();
  const action = useAction();
  const resource = useResource(async () => {
    if (!eventId) throw new Error('Choose an event first.');
    const event = await getEventById(eventId);
    let ticket = null;
    try { ticket = await getTicket(eventId); } catch (error) { if (error.status !== 404) throw error; }
    return { event, ticket };
  }, [eventId, user?.id]);
  const event = resource.data?.event;
  const ticket = resource.data?.ticket;
  const host = event?.host?.id === user?.id;
  const confirmed = ['GOING', 'ATTENDED'].includes(ticket?.status);
  const join = async () => {
    const result = await action.run(() => rsvpToEvent(eventId));
    if (result.ok) { await resource.reload(); Alert.alert(result.value.status === 'WAITLIST' ? 'You are on the waitlist' : 'You are going',
      result.value.status === 'WAITLIST' ? 'The organizer can confirm your place when there is room.' : 'Your entry pass is ready.'); }
  };
  const cancel = () => Alert.alert('Cancel your reservation?', 'Your place will become available to someone else.', [
    { text: 'Keep it', style: 'cancel' }, { text: 'Cancel reservation', style: 'destructive', onPress: async () => {
      if ((await action.run(() => cancelRsvp(eventId))).ok) await resource.reload();
    } },
  ]);
  const remove = () => Alert.alert('Delete this event?', 'Its tickets, chat, reviews and shared memories will also be removed.', [
    { text: 'Keep event', style: 'cancel' }, { text: 'Delete event', style: 'destructive', onPress: async () => {
      if ((await action.run(() => deleteEvent(eventId))).ok) navigation.goBack();
    } },
  ]);
  return <Page title={event?.title || 'Gathering'} eyebrow={event ? [event.category || 'Gathering', event.eventType].filter(Boolean).join(" · ") : undefined}
    refresh={resource.reload} loading={resource.loading}
    actions={event ? <IconButton icon="share-outline" label="Share event details" onPress={() => action.run(() =>
      Share.share({ message: event.title + '\n' + formatDate(event.date) + '\n' + event.location }))} /> : null}>
    <ResourceState resource={resource}>
      {event ? <>
        {event.imageUrl ? <MediaImage uri={event.imageUrl} style={[ui.cover, { height: 230, borderRadius: 26, marginBottom: 20 }]} /> : null}
        <Card>
          {[
            ['calendar-outline', formatDate(event.date), 'Date & time'],
            ['location-outline', event.location, 'Meeting place'],
            ['people-outline', String(event.attendees ?? 0) + ' attending', event.maxAttendees > 0 ? event.maxAttendees + ' places available in total' : 'Open gathering'],
          ].map(([icon, title, detail]) => <View key={icon} style={styles.infoRow}>
            <View style={styles.infoIcon}><Ionicons accessible={false} name={icon} size={22} color={palette.green} /></View>
            <View style={{ flex: 1, gap: 3 }}><Text style={styles.infoTitle}>{title}</Text><Text style={ui.caption}>{detail}</Text></View>
          </View>)}
        </Card>
        {!host ? event.cost > 0 ? <Card><Heading>Paid booking is not available yet</Heading>
          <Text style={ui.muted}>This event has a fee. No payment or ticket will be issued until paid booking is enabled.</Text></Card> :
          !ticket || ['DECLINED', 'INVITED'].includes(ticket.status) ? <Action title={ticket?.status === 'INVITED' ? 'Accept invitation' : 'Join this gathering'}
            icon="add-circle-outline" busy={action.busy} onPress={join} /> : <Card style={{ backgroundColor: colors.accentSubtle }}>
            <View style={ui.row}><Ionicons accessible={false} name={ticket.status === 'WAITLIST' ? 'time-outline' : 'checkmark-circle'} size={25} color={palette.green} />
              <Heading>{ticket.status === 'WAITLIST' ? 'You are on the waitlist' : ticket.status === 'ATTENDED' ? 'You were there' : 'You are going'}</Heading></View>
            {confirmed ? <Action title="View entry pass" icon="qr-code-outline" onPress={() => navigation.navigate('TicketQRCode', { eventId })} /> : null}
            {ticket.status !== 'ATTENDED' ? <Action secondary title="Cancel reservation" busy={action.busy} onPress={cancel} /> : null}
          </Card> : null}
        <SectionHeader title="About this gathering" />
        <Text style={[ui.muted, { marginBottom: 22 }]}>{event.description || 'The organizer has not added a description.'}</Text>
        {event.rules ? <Card><Heading>Good to know</Heading><Text style={ui.muted}>{event.rules}</Text></Card> : null}
        {event.host ? <GroupedList title="Your organizer">
          <SettingRow title={event.host.username} detail={host ? 'That is you' : 'View organizer profile'} last
            trailing={<PersonAvatar user={event.host} size={44} />}
            onPress={() => navigation.navigate(host ? 'SettingsHome' : 'PublicProfile', host ? undefined : { userId: event.host.id })} />
        </GroupedList> : null}
        {host || confirmed ? <GroupedList title="Together, before and after">
          {[
            ['Event chat', 'chatbubbles-outline', 'EventGroupChat'],
            ['Attendees', 'people-outline', 'EventParticipants'],
            ['Live location', 'navigate-outline', 'LiveMapTracking'],
            ['Memories', 'images-outline', 'MediaViewer'],
          ].map(([title, icon, screen], index) => <SettingRow key={screen} title={title} icon={icon} last={index === 3}
            onPress={() => navigation.navigate(screen, { eventId })} />)}
        </GroupedList> : null}
        {host ? <GroupedList title="Organizer tools">
          {[
            ['Manage attendees', 'person-add-outline', 'AttendeeManagement'],
            ['Edit gathering', 'create-outline', 'CreateEvent'],
            ['Scan an entry pass', 'scan-outline', 'Scanner'],
            ['Teams & results', 'trophy-outline', 'TeamFormation'],
          ].map(([title, icon, screen], index) => <SettingRow key={screen} title={title} icon={icon} color={colors.blue} tint={colors.blueSubtle}
            last={index === 3} onPress={() => navigation.navigate(screen, { eventId })} />)}
        </GroupedList> : null}
        {ticket?.status === 'ATTENDED' && !host ? <Action secondary icon="star-outline" title="Review this gathering" onPress={() => navigation.navigate('WriteReview', { eventId })} /> : null}
        {!host ? <Action secondary title="Report gathering" icon="flag-outline" onPress={() => navigation.navigate('ReportEvent', { eventId })} /> :
          <Action secondary danger title="Delete gathering" icon="trash-outline" busy={action.busy} onPress={remove} />}
      </> : null}
    </ResourceState>
  </Page>;
}
const styles = StyleSheet.create({
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 4 },
  infoIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' },
  infoTitle: { fontSize: 16, fontWeight: '600', lineHeight: 22, color: palette.ink },
});
