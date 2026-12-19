import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MagnifyingGlass, Sparkle, Users } from '@phosphor-icons/react';
import { getUsers, sendConnectionRequest } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { Avatar, Button, Card, ErrorBanner, Page, ResourceState } from '../../components/UI';

export default function PeopleDiscoveryPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [sentIds, setSentIds] = useState({});
  const action = useAction();

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const resource = useResource(() => getUsers(query || undefined), [query]);

  const connect = async (id) => {
    const res = await action.run(() => sendConnectionRequest(id));
    if (res.ok) setSentIds((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <Page
      maxWidth="max-w-4xl"
      title="People"
      subtitle="Meet neighbors who share your sports and interests."
      actions={
        <Button variant="secondary" onClick={() => navigate('/matches/find-players')}>
          <Sparkle size={16} /> Suggested partners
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
          aria-label="Search members"
          placeholder="Search by name, neighborhood, or sport"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-2xl border border-border bg-surface py-3 pl-10 pr-4 text-sm text-fg placeholder:text-fg-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
        />
      </div>

      {action.error && <ErrorBanner message={action.error} />}

      <ResourceState
        resource={resource}
        empty={
          resource.data?.length === 0
            ? {
                icon: Users,
                title: 'No members matched',
                detail: 'Try another search term or browse suggested partners.',
              }
            : null
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {resource.data?.map((person) => (
            <Card key={person.id} className="flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar user={person} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold text-fg">{person.username}</p>
                  <p className="truncate text-xs text-fg-muted">
                    {person.neighborhood || person.sportsInterests || 'Localite member'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => navigate(`/profile/${person.id}`)}
                >
                  View profile
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  disabled={!!sentIds[person.id] || action.busy}
                  onClick={() => connect(person.id)}
                >
                  {sentIds[person.id] ? 'Requested' : 'Connect'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </ResourceState>
    </Page>
  );
}
