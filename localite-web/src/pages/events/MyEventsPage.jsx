import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarBlank, Plus } from '@phosphor-icons/react';
import { getMyEvents } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Button, EventCard, Page, ResourceState, SegmentedControl } from '../../components/UI';

export default function MyEventsPage() {
  const navigate = useNavigate();
  const [kind, setKind] = useState('hosted');
  const resource = useResource(() => getMyEvents(kind), [kind]);

  return (
    <Page
      maxWidth="max-w-5xl"
      title="My events"
      subtitle="Everything you are hosting and attending."
      actions={
        <Button onClick={() => navigate('/events/create')}>
          <Plus size={16} weight="bold" /> Create event
        </Button>
      }
    >
      <SegmentedControl
        label="Event list"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'hosted', label: 'Hosting' },
          { value: 'joined', label: 'Attending' },
        ]}
      />
      <ResourceState
        resource={resource}
        empty={
          !resource.loading && resource.data?.length === 0
            ? {
                icon: CalendarBlank,
                title: kind === 'hosted' ? 'Nothing hosted yet' : 'No upcoming plans yet',
                detail:
                  kind === 'hosted'
                    ? 'Bring people together by creating your first gathering.'
                    : 'Join a gathering from Explore to see your ticket here.',
                actionLabel: kind === 'hosted' ? 'Create event' : 'Explore gatherings',
                onAction: () => navigate(kind === 'hosted' ? '/events/create' : '/events'),
              }
            : null
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {resource.data?.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onClick={() => navigate(`/events/${event.id}`)}
            />
          ))}
        </div>
      </ResourceState>
    </Page>
  );
}
