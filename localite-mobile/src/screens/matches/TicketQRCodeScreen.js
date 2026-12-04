import { Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { getEventById, getTicket } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Card, Heading, Page, ResourceState, formatDate, ui } from '../../components/ui/Screen';
export default function TicketQRCodeScreen({ route }) {
  const eventId = route.params?.eventId || route.params?.event?.id;
  const resource = useResource(async () => {
    if (!eventId) throw new Error('Choose an event to view your pass.');
    const [event, ticket] = await Promise.all([getEventById(eventId), getTicket(eventId)]); return { event, ticket };
  }, [eventId]);
  const ticket = resource.data?.ticket;
  return <Page title="Your entry pass" refresh={resource.reload} loading={resource.loading}>
    <ResourceState resource={resource}>
      {resource.data ? <Card><Heading>{resource.data.event.title}</Heading><Text style={ui.muted}>{formatDate(resource.data.event.date)}</Text>
        <Text style={ui.muted}>{resource.data.event.location}</Text>
        {['GOING', 'ATTENDED'].includes(ticket.status) ? <View style={{ alignItems: 'center', paddingVertical: 28 }}>
          <QRCode value={JSON.stringify({ eventId, ticketId: ticket.ticketId })} size={220} backgroundColor="#fff" color="#172a22" />
        </View> : <Text style={ui.muted}>A valid entry code appears after your place is confirmed.</Text>}
        <Text selectable style={ui.caption}>{ticket.ticketId}</Text><Heading>{ticket.status === 'ATTENDED' ? 'Already checked in' :
          ticket.status === 'GOING' ? 'Confirmed' : ticket.status === 'WAITLIST' ? 'Waitlisted' : ticket.status === 'INVITED' ? 'Invitation pending' : 'Cancelled'}</Heading>
        <Text style={ui.muted}>Show this code to the organizer. Keep it private.</Text>
      </Card> : null}
    </ResourceState>
  </Page>;
}
