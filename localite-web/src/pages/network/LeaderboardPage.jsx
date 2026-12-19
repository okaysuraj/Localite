import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy } from '@phosphor-icons/react';
import { getCategories, getLeaderboard } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Avatar, Page, ResourceState } from '../../components/UI';

export default function LeaderboardPage() {
  const navigate = useNavigate();
  const [sport, setSport] = useState('');
  const categories = useResource(getCategories, [], []);
  const resource = useResource(() => getLeaderboard(sport), [sport]);

  return (
    <Page
      maxWidth="max-w-3xl"
      eyebrow="COMPETITION"
      title="Sports leaderboard"
      subtitle="Standings updated from confirmed match results."
    >
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {['', ...(categories.data || [])].map((name) => (
          <button
            key={name || 'all'}
            type="button"
            aria-pressed={sport === name}
            onClick={() => setSport(name)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              sport === name
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-surface text-fg hover:bg-bg-subtle'
            }`}
          >
            {name || 'All sports'}
          </button>
        ))}
      </div>

      <ResourceState
        resource={resource}
        empty={
          !resource.loading && resource.data?.length === 0
            ? {
                icon: Trophy,
                title: 'The first result starts the leaderboard',
                detail: "Organizers can submit a result from an event's teams and results page.",
              }
            : null
        }
      >
        <div className="space-y-2.5">
          {resource.data?.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(`/profile/${item.userId}`)}
              className="flex w-full items-center gap-3.5 rounded-card border border-border bg-surface p-4 text-left transition hover:border-accent/40"
            >
              <span className="w-7 text-center text-base font-bold text-fg-muted tabular-nums">
                {index + 1}
              </span>
              <Avatar user={item} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-fg">{item.username}</p>
                <p className="text-xs text-fg-muted">
                  {item.sportName} · {item.wins} wins · {item.losses} losses
                </p>
              </div>
              <span className="text-lg font-bold text-accent tabular-nums">{item.points}</span>
            </button>
          ))}
        </div>
      </ResourceState>
    </Page>
  );
}
