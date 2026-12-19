import { formatDate } from '../../utils/format';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode } from '@phosphor-icons/react';
import { getEventById, getTicket } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Badge, Card, Page, ResourceState } from '../../components/UI';

export default function TicketQRCodePage() {
  const { eventId: rawId, id } = useParams();
  const eventId = Number(rawId || id);
  const resource = useResource(async () => {
    const [event, ticket] = await Promise.all([getEventById(eventId), getTicket(eventId)]);
    return { event, ticket };
  }, [eventId]);

  const event = resource.data?.event;
  const ticket = resource.data?.ticket;

  return (
    <Page maxWidth="max-w-md" eyebrow="ENTRY PASS" title={event?.title || 'Your pass'}>
      <ResourceState
        resource={resource}
        empty={
          !resource.loading && !ticket?.ticketId
            ? {
                icon: QrCode,
                title: 'No confirmed pass yet',
                detail: 'Join the event or wait for organizer approval to receive a scannable pass.',
              }
            : null
        }
      >
        {ticket?.ticketId && (
          <Card className="flex flex-col items-center gap-5 text-center">
            <Badge tone={ticket.checkedIn ? 'accent' : 'blue'}>
              {ticket.checkedIn ? 'Checked in' : ticket.status}
            </Badge>
            <div className="rounded-2xl border border-border bg-white p-4">
              <QRCodeSVG value={String(ticket.ticketId)} size={210} level="M" includeMargin={false} />
            </div>
            <div className="space-y-1">
              <p className="font-mono text-sm font-medium text-fg break-all">{ticket.ticketId}</p>
              {event && (
                <>
                  <p className="text-sm text-fg-muted">{formatDate(event.date)}</p>
                  <p className="text-sm text-fg-muted">{event.location}</p>
                </>
              )}
              {ticket.team && (
                <div className="pt-2">
                  <Badge tone="neutral">Team: {ticket.team}</Badge>
                </div>
              )}
            </div>
          </Card>
        )}
      </ResourceState>
    </Page>
  );
}
