import { useNavigate } from 'react-router-dom';
import { Users } from '@phosphor-icons/react';
import { getSuggestedPartners } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Avatar, Button, Card, Page, ResourceState } from '../../components/UI';

export default function SuggestedPeoplePage() {
  const navigate = useNavigate();
  const resource = useResource(getSuggestedPartners);

  return (
    <Page
      maxWidth="max-w-4xl"
      eyebrow="MATCHMAKING"
      title="Suggested partners"
      subtitle="Members matched from your sports interests and neighborhood."
    >
      <ResourceState
        resource={resource}
        empty={
          resource.data?.length === 0
            ? {
                icon: Users,
                title: 'No suggestions yet',
                detail: 'Add your interests and neighborhood in Edit Profile to improve suggestions.',
              }
            : null
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {resource.data?.map((person) => (
            <Card key={person.id} className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar user={person} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-fg">{person.username}</p>
                  <p className="truncate text-xs text-fg-muted">
                    {person.neighborhood || person.sportsInterests || 'Shared interests'}
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/profile/${person.id}`)}
              >
                View profile
              </Button>
            </Card>
          ))}
        </div>
      </ResourceState>
    </Page>
  );
}
