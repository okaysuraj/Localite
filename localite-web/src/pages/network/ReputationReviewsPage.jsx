import { useParams } from 'react-router-dom';
import { Star } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { getReviews, getUser } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import { Badge, Card, Page, ResourceState } from '../../components/UI';

export default function ReputationReviewsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const userId = id ? Number(id) : user?.id;

  const resource = useResource(async () => {
    const [profile, reviews] = await Promise.all([getUser(userId), getReviews(userId)]);
    return { profile, reviews };
  }, [userId]);

  const reviews = resource.data?.reviews || [];

  return (
    <Page
      maxWidth="max-w-3xl"
      eyebrow="REPUTATION"
      title={resource.data?.profile?.username ? `${resource.data.profile.username}'s reviews` : 'Reviews'}
      subtitle="Verified feedback from attendees who checked in."
    >
      <ResourceState
        resource={resource}
        empty={
          !resource.loading && reviews.length === 0
            ? {
                icon: Star,
                title: 'No reviews yet',
                detail: 'Checked-in attendees can leave a review after an event.',
              }
            : null
        }
      >
        {resource.data?.profile && (
          <Card className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-fg-muted uppercase">
                Average rating
              </p>
              <p className="mt-1 text-3xl font-bold text-fg tabular-nums">
                {Number(resource.data.profile.averageRating || 0).toFixed(1)}
              </p>
            </div>
            <Badge tone="accent">{reviews.length} review{reviews.length === 1 ? '' : 's'}</Badge>
          </Card>
        )}
        <div className="space-y-3">
          {reviews.map((review) => (
            <Card key={review.id} className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-fg">
                  {review.reviewer?.username || 'Attendee'}
                </p>
                <Badge tone="orange">{review.rating} / 5</Badge>
              </div>
              {review.comment && <p className="text-sm text-fg-muted">{review.comment}</p>}
              {review.event?.title && (
                <p className="text-xs text-fg-faint">{review.event.title}</p>
              )}
            </Card>
          ))}
        </div>
      </ResourceState>
    </Page>
  );
}
