import { formatDate } from '../../utils/format';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CalendarBlank,
  MapPin,
  Users,
  ShareNetwork,
  CheckCircle,
  Clock,
  QrCode,
  ChatCircleDots,
  NavigationArrow,
  Images,
  UserPlus,
  PencilSimple,
  Scan,
  Trophy,
  Star,
  Flag,
  Trash,
} from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { useAction, useResource } from '../../hooks/useResource';
import { cancelRsvp, deleteEvent, getEventById, getTicket, rsvpToEvent } from '../../services/api';
import { AuthMedia } from '../../components/AuthMedia';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorBanner,
  GroupedList,
  Page,
  ResourceState,
  SectionHeader,
  SettingRow,
} from '../../components/UI';

export default function EventDetailPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const action = useAction();
  const [notice, setNotice] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const resource = useResource(async () => {
    if (!Number.isSafeInteger(eventId) || eventId <= 0) throw new Error('Invalid event ID.');
    const event = await getEventById(eventId);
    let ticket = null;
    if (user?.id) {
      try {
        ticket = await getTicket(eventId);
      } catch (err) {
        if (err.status !== 404) throw err;
      }
    }
    return { event, ticket };
  }, [eventId, user?.id]);

  const event = resource.data?.event;
  const ticket = resource.data?.ticket;
  const host = !!user?.id && event?.host?.id === user.id;
  const confirmed = ['GOING', 'ATTENDED'].includes(ticket?.status);

  const shareEvent = async () => {
    if (!event) return;
    const text = `${event.title}\n${formatDate(event.date)}\n${event.location}\n${window.location.href}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: event.title, text, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setNotice('Event link copied to clipboard.');
      }
    } catch {
      // User cancelled share dialog
    }
  };

  const join = async () => {
    setNotice('');
    const result = await action.run(() => rsvpToEvent(eventId));
    if (result.ok) {
      await resource.reload();
      setNotice(
        result.value.status === 'WAITLIST'
          ? 'You are on the waitlist. The organizer can confirm your place when there is room.'
          : 'You are going! Your entry pass is ready.',
      );
    }
  };

  const handleCancel = async () => {
    const result = await action.run(() => cancelRsvp(eventId));
    setConfirmCancel(false);
    if (result.ok) {
      await resource.reload();
      setNotice('Reservation cancelled.');
    }
  };

  const handleDelete = async () => {
    const result = await action.run(() => deleteEvent(eventId));
    setConfirmDelete(false);
    if (result.ok) navigate('/my-events', { replace: true });
  };

  const mapsHref = event?.latitude != null && event?.longitude != null
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.latitude},${event.longitude}`)}`
    : event?.location
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`
      : null;

  return (
    <Page
      maxWidth="max-w-3xl"
      eyebrow={event ? [event.category || 'Gathering', event.eventType].filter(Boolean).join(' · ') : undefined}
      title={event?.title || 'Gathering'}
      actions={
        event && (
          <Button variant="secondary" size="sm" onClick={shareEvent}>
            <ShareNetwork size={16} /> Share
          </Button>
        )
      }
    >
      {action.error && <ErrorBanner message={action.error} />}
      {notice && (
        <div className="rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          {notice}
        </div>
      )}

      <ResourceState resource={resource}>
        {event && (
          <>
            {event.imageUrl && (
              <div className="overflow-hidden rounded-card border border-border bg-bg-subtle">
                <AuthMedia
                  src={event.imageUrl}
                  alt={event.title}
                  className="max-h-[360px] w-full object-cover"
                />
              </div>
            )}

            <Card className="space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle text-accent">
                  <CalendarBlank size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-fg">{formatDate(event.date)}</p>
                  <p className="text-xs text-fg-muted">Date & time</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle text-accent">
                    <MapPin size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-fg">{event.location}</p>
                    <p className="text-xs text-fg-muted">Meeting place</p>
                  </div>
                </div>
                {mapsHref && (
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 text-xs font-semibold text-accent hover:underline"
                  >
                    Directions
                  </a>
                )}
              </div>
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle text-accent">
                  <Users size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-fg">
                    {event.attendees ?? 0} attending
                  </p>
                  <p className="text-xs text-fg-muted">
                    {event.maxAttendees > 0
                      ? `${event.maxAttendees} places available in total`
                      : 'Open gathering'}
                  </p>
                </div>
              </div>
            </Card>

            {!host && (
              Number(event.cost) > 0 ? (
                <Card className="space-y-1.5 border-orange/30 bg-orange-subtle">
                  <Badge tone="orange">${event.cost}</Badge>
                  <h2 className="text-base font-semibold text-fg pt-1">
                    Paid booking is not available yet
                  </h2>
                  <p className="text-sm text-fg-muted">
                    This event has a fee. No payment or ticket will be issued until paid booking is enabled.
                  </p>
                </Card>
              ) : !ticket || ['DECLINED', 'INVITED'].includes(ticket.status) ? (
                <Button className="w-full" size="lg" busy={action.busy} onClick={join}>
                  {ticket?.status === 'INVITED' ? 'Accept invitation' : 'Join this gathering'}
                </Button>
              ) : (
                <Card className="space-y-3 border-accent/25 bg-accent-subtle">
                  <div className="flex items-center gap-2 text-accent">
                    {ticket.status === 'WAITLIST' ? (
                      <Clock size={22} />
                    ) : (
                      <CheckCircle size={22} weight="fill" />
                    )}
                    <h2 className="text-base font-semibold text-fg">
                      {ticket.status === 'WAITLIST'
                        ? 'You are on the waitlist'
                        : ticket.status === 'ATTENDED'
                          ? 'You were there'
                          : 'You are going'}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {confirmed && (
                      <Button onClick={() => navigate(`/events/${eventId}/ticket`)}>
                        <QrCode size={17} /> View entry pass
                      </Button>
                    )}
                    {ticket.status !== 'ATTENDED' && (
                      <Button variant="secondary" onClick={() => setConfirmCancel(true)}>
                        Cancel reservation
                      </Button>
                    )}
                  </div>
                </Card>
              )
            )}

            <div>
              <SectionHeader title="About this gathering" />
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-fg-muted">
                {event.description || 'The organizer has not added a description.'}
              </p>
            </div>

            {event.rules && (
              <Card>
                <h2 className="text-base font-semibold text-fg">Good to know</h2>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-fg-muted">{event.rules}</p>
              </Card>
            )}

            {event.host && (
              <GroupedList title="Your organizer">
                <SettingRow
                  title={event.host.username}
                  detail={host ? 'That is you' : 'View organizer profile'}
                  trailing={<Avatar user={event.host} size="md" />}
                  last
                  onClick={() => navigate(host ? '/settings' : `/profile/${event.host.id}`)}
                />
              </GroupedList>
            )}

            {(host || confirmed) && (
              <GroupedList title="Together, before and after">
                <SettingRow
                  icon={ChatCircleDots}
                  title="Event chat"
                  onClick={() => navigate(`/events/${eventId}/chat`)}
                />
                <SettingRow
                  icon={Users}
                  title="Attendees"
                  onClick={() => navigate(`/events/${eventId}/participants`)}
                />
                <SettingRow
                  icon={NavigationArrow}
                  title="Live location"
                  onClick={() => navigate(`/events/${eventId}/map`)}
                />
                <SettingRow
                  icon={Images}
                  title="Memories"
                  last
                  onClick={() => navigate(`/events/${eventId}/media`)}
                />
              </GroupedList>
            )}

            {host && (
              <GroupedList title="Organizer tools">
                <SettingRow
                  icon={UserPlus}
                  tone="blue"
                  title="Manage attendees"
                  onClick={() => navigate(`/events/${eventId}/participants`)}
                />
                <SettingRow
                  icon={PencilSimple}
                  tone="blue"
                  title="Edit gathering"
                  onClick={() => navigate(`/events/${eventId}/edit`)}
                />
                <SettingRow
                  icon={Scan}
                  tone="blue"
                  title="Check in an entry pass"
                  onClick={() => navigate(`/events/${eventId}/checkin`)}
                />
                <SettingRow
                  icon={Trophy}
                  tone="blue"
                  title="Teams & results"
                  last
                  onClick={() => navigate(`/matches/${eventId}/teams`)}
                />
              </GroupedList>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              {ticket?.status === 'ATTENDED' && !host && (
                <Button variant="secondary" onClick={() => navigate(`/events/${eventId}/review`)}>
                  <Star size={16} /> Review this gathering
                </Button>
              )}
              {!host ? (
                <Button variant="secondary" onClick={() => navigate(`/report/event/${eventId}`)}>
                  <Flag size={16} /> Report gathering
                </Button>
              ) : (
                <Button variant="danger-outline" onClick={() => setConfirmDelete(true)}>
                  <Trash size={16} /> Delete gathering
                </Button>
              )}
            </div>
          </>
        )}
      </ResourceState>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel your reservation?"
        message="Your place will become available to someone else."
        confirmLabel="Cancel reservation"
        danger
        busy={action.busy}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={handleCancel}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Delete this event?"
        message="Its tickets, chat, reviews, and shared memories will also be removed."
        confirmLabel="Delete event"
        danger
        busy={action.busy}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
      />
    </Page>
  );
}
