import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MagnifyingGlass, Users } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { getUsers } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Avatar, Page, ResourceState } from '../../components/UI';

export default function NewConversationPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const resource = useResource(() => getUsers(query || undefined), [query]);
  const list = (resource.data || []).filter((person) => person.id !== user?.id);

  return (
    <Page
      maxWidth="max-w-2xl"
      title="New message"
      subtitle="Choose a member to start a conversation."
    >
      <div className="relative">
        <MagnifyingGlass
          size={18}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-faint"
        />
        <input
          type="search"
          aria-label="Search members"
          placeholder="Search by name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-2xl border border-border bg-surface py-3 pl-10 pr-4 text-sm text-fg placeholder:text-fg-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
        />
      </div>

      <ResourceState
        resource={resource}
        empty={
          !resource.loading && list.length === 0
            ? {
                icon: Users,
                title: 'No members found',
                detail: 'Try a different name.',
              }
            : null
        }
      >
        <div className="space-y-2">
          {list.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => navigate(`/messages/${person.id}`)}
              className="flex w-full items-center gap-3 rounded-card border border-border bg-surface p-4 text-left transition hover:border-accent/40"
            >
              <Avatar user={person} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-fg">{person.username}</p>
                <p className="truncate text-xs text-fg-muted">
                  {person.neighborhood || person.sportsInterests || 'Localite member'}
                </p>
              </div>
            </button>
          ))}
        </div>
      </ResourceState>
    </Page>
  );
}
