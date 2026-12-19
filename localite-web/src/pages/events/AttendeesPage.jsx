import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Scan, Users } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { useAction, useResource } from '../../hooks/useResource';
import {
  checkInAttendee,
  getEventById,
  getEventRsvps,
  getUsers,
  inviteToEvent,
  manageWaitlist,
} from '../../services/api';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ErrorBanner,
  Field,
  Page,
  ResourceState,
  SectionHeader,
} from '../../components/UI';

export default function AttendeesPage() {
  const { id, eventId: paramEventId } = useParams();
  const eventId = Number(id || paramEventId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const action = useAction();
  const [search, setSearch] = useState('');
  const [inviteQuery, setInviteQuery] = useState('');
  const [notice, setNotice] = useState('');

  const resource = useResource(async () => {
    const [event, rsvps] = await Promise.all([getEventById(eventId), getEventRsvps(eventId)]);
    return { event, rsvps };
  }, [eventId]);

  const members = useResource(
    () => (inviteQuery.trim().length >= 2 ? getUsers(inviteQuery.trim()) : Promise.resolve([])),
    [inviteQuery],
    [],
  );

  const isHost = !!user?.id && resource.data?.event?.host?.id === user.id;
  const filtered = (resource.data?.rsvps || []).filter((rsvp) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const name = rsvp.user?.username || rsvp.username || '';
    return name.toLowerCase().includes(q) || String(rsvp.status || '').toLowerCase().includes(q);
  });

  const handleWaitlist = async (userId, decision) => {
    setNotice('');
    const res = await action.run(() => manageWaitlist(eventId, userId, decision));
    if (res.ok) {
      setNotice(decision === 'approve' ? 'Attendee approved.' : 'Waitlist request rejected.');
      await resource.reload();
    }
  };

  const handleCheckIn = async (ticketId) => {
    setNotice('');
    const res = await action.run(() => checkInAttendee(eventId, ticketId));
    if (res.ok) {
      setNotice('Attendee checked in.');
      await resource.reload();
    }
  };

  const handleInvite = async (userId) => {
    setNotice('');
    const res = await action.run(() => inviteToEvent(eventId, userId));
    if (res.ok) setNotice('Invitation sent.');
  };

  return (
    <Page
      maxWidth="max-w-3xl"
      eyebrow={resource.data?.event?.title || 'ATTENDEES'}
      title="Attendees"
      actions={
        isHost && (
          <Button variant="secondary" onClick={() => navigate(`/events/${eventId}/checkin`)}>
            <Scan size={16} /> Check-in scanner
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

      <Field
        placeholder="Filter attendees by name or status"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <ResourceState
        resource={resource}
        empty={
          filtered.length === 0
            ? {
                icon: Users,
                title: 'No attendees to show',
                detail: search ? 'Try clearing your filter.' : 'RSVPs will appear here.',
              }
            : null
        }
      >
        <div className="space-y-3">
          {filtered.map((rsvp) => {
            const person = rsvp.user || rsvp;
            const personId = person.id || rsvp.userId;
            return (
              <Card key={rsvp.id || personId} className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/profile/${personId}`)}
                  className="flex min-w-0 items-center gap-3 text-left"
                >
                  <Avatar user={person} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-fg">{person.username || 'Member'}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <Badge
                        tone={
                          rsvp.status === 'ATTENDED'
                            ? 'accent'
                            : rsvp.status === 'WAITLIST'
                              ? 'orange'
                              : 'blue'
                        }
                      >
                        {rsvp.status}
                      </Badge>
                      {rsvp.team && <Badge tone="neutral">{rsvp.team}</Badge>}
                    </div>
                  </div>
                </button>
                {isHost && (
                  <div className="flex flex-wrap gap-2">
                    {rsvp.status === 'WAITLIST' && (
                      <>
                        <Button size="sm" busy={action.busy} onClick={() => handleWaitlist(personId, 'approve')}>
                          Approve
                        </Button>
                        <Button
                          variant="danger-outline"
                          size="sm"
                          busy={action.busy}
                          onClick={() => handleWaitlist(personId, 'reject')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {rsvp.status === 'GOING' && rsvp.ticketId && (
                      <Button
                        variant="secondary"
                        size="sm"
                        busy={action.busy}
                        onClick={() => handleCheckIn(rsvp.ticketId)}
                      >
                        Check in
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {isHost && (
          <div className="pt-4 space-y-3">
            <SectionHeader title="Invite a member" />
            <Field
              placeholder="Search members by name (2+ characters)"
              value={inviteQuery}
              onChange={(e) => setInviteQuery(e.target.value)}
            />
            {members.data?.map((person) => (
              <Card key={person.id} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={person} size="sm" />
                  <p className="truncate text-sm font-semibold text-fg">{person.username}</p>
                </div>
                <Button size="sm" variant="secondary" busy={action.busy} onClick={() => handleInvite(person.id)}>
                  Invite
                </Button>
              </Card>
            ))}
          </div>
        )}
      </ResourceState>
    </Page>
  );
}
