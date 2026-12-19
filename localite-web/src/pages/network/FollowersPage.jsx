import { useNavigate, useParams } from 'react-router-dom';
import { Users } from '@phosphor-icons/react';
import { getFollowers } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Avatar, Page, ResourceState } from '../../components/UI';

export default function FollowersPage({ following = false }) {
  const { id } = useParams();
  const userId = Number(id);
  const navigate = useNavigate();
  const resource = useResource(() => getFollowers(userId, following), [userId, following]);

  return (
    <Page
      maxWidth="max-w-2xl"
      title={following ? 'Following' : 'Followers'}
      subtitle={following ? 'Members this account follows.' : 'Members following this account.'}
    >
      <ResourceState
        resource={resource}
        empty={
          !resource.loading && resource.data?.length === 0
            ? {
                icon: Users,
                title: following ? 'Not following anyone yet' : 'No followers yet',
              }
            : null
        }
      >
        <div className="space-y-2.5">
          {resource.data?.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => navigate(`/profile/${person.id}`)}
              className="flex w-full items-center gap-3 rounded-card border border-border bg-surface p-4 text-left transition hover:border-accent/40"
            >
              <Avatar user={person} />
              <div className="min-w-0">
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
