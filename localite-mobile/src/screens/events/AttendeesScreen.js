import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { getEventById, getEventRsvps, checkInAttendee, manageWaitlist, getUsers, inviteToEvent } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useAction, useResource } from '../../hooks/useResource';
import { Action, Card, Field, Heading, Page, PersonAvatar, ResourceState, ui } from '../../components/ui/Screen';
export default function AttendeesScreen({ navigation, route }) {
  const eventId = route.params?.eventId;
  const { user } = useAuth();
  const action = useAction();
  const [inviteSearch, setInviteSearch] = useState('');
  const [members, setMembers] = useState(null);
  const resource = useResource(async () => {
    if (!eventId) throw new Error('Choose an event first.');
    const [event, attendees] = await Promise.all([getEventById(eventId), getEventRsvps(eventId)]);
    return { event, attendees };
  }, [eventId]);
  const host = resource.data?.event.host.id === user?.id;
  const perform = async task => { if ((await action.run(task)).ok) await resource.reload(); };
  return <Page title={host ? 'Manage attendees' : 'Attendees'} refresh={resource.reload} loading={resource.loading}>
    <ResourceState resource={resource}>
      <Heading>{resource.data?.event.title}</Heading>
      {host ? <Action secondary title="Scan an entry pass" onPress={() => navigation.navigate('Scanner', { eventId })} /> : null}
      {host ? <Action secondary title="Invite a member" busy={action.busy} onPress={async () => {
        const result = await action.run(getUsers); if (result.ok) setMembers(result.value);
      }} /> : null}
      {members ? <Card><Field label="Find a member to invite" value={inviteSearch} onChangeText={setInviteSearch} placeholder="Name" autoFocus />
        {members.filter(person => person.id !== user.id && !resource.data.attendees.some(item => item.user.id === person.id)
          && person.username.toLowerCase().includes(inviteSearch.toLowerCase())).map(person =>
          <Action key={person.id} secondary title={'Invite ' + person.username} busy={action.busy} onPress={async () => {
            if ((await action.run(() => inviteToEvent(eventId, person.id))).ok) {
              Alert.alert('Invitation sent', 'They can accept it from Notifications or My events.'); setMembers(null);
            }
          }} />)}<Action secondary title="Close invitations" onPress={() => setMembers(null)} /></Card> : null}
      {resource.data?.attendees.length === 0 ? <Text style={ui.muted}>No one has joined this event yet.</Text> : null}
      {resource.data?.attendees.map(item => <Card key={item.id}><View style={ui.row}><PersonAvatar user={item.user} />
        <View style={{ flex: 1 }}><Text style={ui.heading}>{item.user.username}</Text><Text style={ui.muted}>{item.status === 'GOING' ? 'Confirmed' :
          item.status === 'WAITLIST' ? 'Waiting for a place' : item.status === 'ATTENDED' ? 'Checked in' : 'Cancelled'}</Text></View></View>
        <Action secondary title="View profile" onPress={() => navigation.navigate('PublicProfile', { userId: item.user.id })} />
        {host && item.status === 'GOING' ? <Action title="Check in" busy={action.busy}
          onPress={() => perform(() => checkInAttendee(eventId, item.ticketId))} /> : null}
        {host && item.status === 'WAITLIST' ? <View style={ui.row}><Action title="Approve place" busy={action.busy}
          onPress={() => perform(() => manageWaitlist(eventId, item.user.id, 'approve'))} />
          <Action secondary title="Decline" busy={action.busy} onPress={() => perform(() => manageWaitlist(eventId, item.user.id, 'reject'))} /></View> : null}
      </Card>)}
    </ResourceState>
  </Page>;
}
