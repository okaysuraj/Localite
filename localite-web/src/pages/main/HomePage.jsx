import { useNavigate } from 'react-router-dom';
import { CalendarBlank, Compass, Plus, Users } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { useResource } from '../../hooks/useResource';
import { getEvents, getFeed, getRecommendedEvents } from '../../services/api';
import { Button, EmptyState, EventCard, Page, ResourceState, SectionHeader } from '../../components/UI';

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const resource = useResource(async () => {
    const [recommended, events, feed] = await Promise.all([
      getRecommendedEvents(),
      getEvents({ limit: 10 }),
      getFeed(),
    ]);
    return { recommended, events, feed };
  }, [user?.id]);

  const events = resource.data?.recommended?.length
    ? resource.data.recommended
    : resource.data?.events || [];

  return (
    <Page
      maxWidth="max-w-5xl"
      eyebrow={user?.username ? `HELLO, ${user.username.toUpperCase()}` : 'WELCOME TO LOCALITE'}
      title="Good things, nearby."
      subtitle="Find your people. Make a little room for a good plan."
      actions={
        <Button onClick={() => navigate('/events/create')}>
          <Plus size={16} weight="bold" /> Create event
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          {
            title: 'My plans',
            detail: 'Your next get-together',
            icon: CalendarBlank,
            to: '/my-events',
          },
          {
            title: 'Explore',
            detail: 'Find something you love',
            icon: Compass,
            to: '/events',
          },
        ].map(({ title, detail, icon: Icon, to }) => (
          <button
            key={to}
            type="button"
            onClick={() => navigate(to)}
            className="flex flex-col items-start gap-2 rounded-card border border-border bg-surface p-5 text-left transition hover:border-accent/40 hover:shadow-sm"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-subtle text-accent">
              <Icon size={21} />
            </div>
            <p className="text-base font-semibold text-fg">{title}</p>
            <p className="text-xs text-fg-muted">{detail}</p>
          </button>
        ))}
      </div>

      <ResourceState resource={resource}>
        <SectionHeader
          title="Picked for you"
          actionLabel="See all"
          onAction={() => navigate('/events')}
        />
        {events.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onClick={() => navigate(`/events/${event.id}`)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CalendarBlank}
            title="Your next gathering starts here"
            detail="A walk, a game, a shared interest. Explore an event or bring people together."
            actionLabel="Explore gatherings"
            onAction={() => navigate('/events')}
          />
        )}

        <SectionHeader
          title="Your community"
          actionLabel="Find people"
          onAction={() => navigate('/network')}
        />
        {resource.data?.feed?.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {resource.data.feed.map((item) => (
              <div key={item.event.id} className="space-y-2">
                <p className="px-1 text-xs font-medium text-fg-muted">
                  {item.actor?.username} is hosting
                </p>
                <EventCard
                  event={item.event}
                  onClick={() => navigate(`/events/${item.event.id}`)}
                />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="A little quiet here"
            detail="Follow local organizers to keep their next gathering close."
          />
        )}
      </ResourceState>
    </Page>
  );
}
