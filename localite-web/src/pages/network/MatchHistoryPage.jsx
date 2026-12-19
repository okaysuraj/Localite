import { formatDate } from '../../utils/format';
import { useParams } from 'react-router-dom';
import { Trophy } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { getMatchHistory } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Badge, Card, Page, ResourceState } from '../../components/UI';

export default function MatchHistoryPage() {
  const { userId: rawId } = useParams();
  const { user } = useAuth();
  const userId = rawId ? Number(rawId) : user?.id;
  const resource = useResource(() => getMatchHistory(userId), [userId]);

  return (
    <Page
      maxWidth="max-w-3xl"
      eyebrow="RESULTS"
      title="Match history"
      subtitle="Recorded outcomes from confirmed gatherings."
    >
      <ResourceState
        resource={resource}
        empty={
          !resource.loading && resource.data?.length === 0
            ? {
                icon: Trophy,
                title: 'No match results yet',
                detail: 'Completed match scores recorded by organizers appear here.',
              }
            : null
        }
      >
        <div className="space-y-3">
          {resource.data?.map((match) => (
            <Card key={match.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-base font-semibold text-fg">{match.eventTitle}</p>
                {match.category && <Badge tone="accent">{match.category}</Badge>}
              </div>
              <p className="text-sm text-fg">
                <span className="font-semibold text-accent">{match.winner}</span> defeated{' '}
                <span className="font-medium text-fg-muted">{match.loser}</span>
                {match.score ? ` · ${match.score}` : ''}
              </p>
              {match.date && <p className="text-xs text-fg-faint">{formatDate(match.date)}</p>}
            </Card>
          ))}
        </div>
      </ResourceState>
    </Page>
  );
}
