import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarBlank, Compass, MagnifyingGlass, NavigationArrow } from '@phosphor-icons/react';
import { getCategories, getEvents } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import {
  Button,
  ErrorBanner,
  EventCard,
  Page,
  ResourceState,
  SectionHeader,
  SegmentedControl,
} from '../../components/UI';

export default function ExplorePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || searchParams.get('search') || '');
  const [query, setQuery] = useState(search.trim());
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [time, setTime] = useState('');
  const [price, setPrice] = useState('');
  const [nearby, setNearby] = useState(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const action = useAction();

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = search.trim();
      setQuery(next);
      const updated = new URLSearchParams();
      if (next) updated.set('q', next);
      if (category) updated.set('category', category);
      setSearchParams(updated, { replace: true });
    }, 350);
    return () => clearTimeout(timer);
  }, [search, category, setSearchParams]);

  const categories = useResource(getCategories, [], []);
  const params = {
    q: query || undefined,
    category: category || undefined,
    timeFilter: time || undefined,
    priceFilter: price || undefined,
    lat: nearby?.latitude,
    lng: nearby?.longitude,
    radius: nearby ? 10 : undefined,
    limit: 20,
  };

  const resource = useResource(async () => {
    const events = await getEvents(params);
    setPage(0);
    setHasMore(events.length === 20);
    return events;
  }, [query, category, time, price, nearby?.latitude, nearby?.longitude]);

  const loadMore = async () => {
    const result = await action.run(() => getEvents({ ...params, page: page + 1 }));
    if (result.ok) {
      resource.setData((current) => [...(current || []), ...result.value]);
      setPage((p) => p + 1);
      setHasMore(result.value.length === 20);
    }
  };

  const toggleNearby = () =>
    action.run(
      () =>
        new Promise((resolve, reject) => {
          if (nearby) {
            setNearby(null);
            resolve();
            return;
          }
          if (!navigator.geolocation) {
            reject(new Error('Geolocation is not supported in this browser.'));
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setNearby({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
              resolve();
            },
            () => reject(new Error('Allow location access to find events within 10 km.')),
            { timeout: 10000 },
          );
        }),
    );

  return (
    <Page
      maxWidth="max-w-5xl"
      title="Explore"
      subtitle="More of what you love. A little closer to home."
      actions={
        <Button variant="secondary" onClick={() => navigate('/my-events')}>
          <CalendarBlank size={16} /> My events
        </Button>
      }
    >
      <div className="relative">
        <MagnifyingGlass
          size={18}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-faint"
        />
        <input
          type="search"
          aria-label="Search events"
          placeholder="Events, interests, or places"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-2xl border border-border bg-surface py-3 pl-10 pr-4 text-sm text-fg placeholder:text-fg-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
        />
      </div>

      {action.error && <ErrorBanner message={action.error} />}
      {categories.error && <ErrorBanner message={categories.error} onRetry={categories.reload} />}

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {[['', 'All interests'], ...(categories.data || []).map((name) => [name, name])].map(
          ([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={category === id}
              onClick={() => setCategory(id)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                category === id
                  ? 'border-accent bg-accent text-white'
                  : 'border-border bg-surface text-fg hover:bg-bg-subtle'
              }`}
            >
              {label}
            </button>
          ),
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Event date"
          value={time}
          onChange={setTime}
          options={[
            { value: '', label: 'Any day' },
            { value: 'today', label: 'Today' },
            { value: 'weekend', label: 'Weekend' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-bg-subtle p-1">
            {[
              ['', 'Any price'],
              ['Free', 'Free'],
              ['Paid', 'Paid'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={price === id}
                onClick={() => setPrice(id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  price === id ? 'bg-surface text-accent shadow-sm' : 'text-fg-muted hover:text-fg'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <Button
            variant={nearby ? 'primary' : 'secondary'}
            size="sm"
            busy={action.busy}
            onClick={toggleNearby}
          >
            <NavigationArrow size={15} /> {nearby ? 'Nearby on' : 'Near me'}
          </Button>
        </div>
      </div>

      {nearby && (
        <p className="text-xs text-fg-muted">
          Showing gatherings within 10 km of your current location. Click &ldquo;Nearby on&rdquo; to clear.
        </p>
      )}

      <SectionHeader title={category || 'Discover gatherings'} />
      <ResourceState
        resource={resource}
        empty={
          !resource.loading && resource.data?.length === 0
            ? {
                icon: Compass,
                title: 'No gatherings just yet',
                detail: 'Try another interest, date, or location.',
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
        {hasMore && (
          <div className="flex justify-center pt-2">
            <Button variant="secondary" busy={action.busy} onClick={loadMore}>
              Show more
            </Button>
          </div>
        )}
      </ResourceState>
    </Page>
  );
}
