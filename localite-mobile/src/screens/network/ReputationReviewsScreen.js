import { Text } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useResource } from '../../hooks/useResource';
import { getReviews, getUser } from '../../services/api';
import { Card, Heading, Page, ResourceState, formatDate, ui } from '../../components/ui/Screen';
export default function ReputationReviewsScreen({ route }) {
  const { user } = useAuth();
  const id = route.params?.userId || user?.id;
  const resource = useResource(async () => {
    const [profile, reviews] = await Promise.all([getUser(id), getReviews(id)]); return { profile, reviews };
  }, [id]);
  return <Page title="Community reviews" refresh={resource.reload} loading={resource.loading}>
    <ResourceState resource={resource}>
      <Card><Heading>{resource.data?.profile.username}</Heading><Text style={ui.muted}>{resource.data?.reviews.length ?
        `${resource.data.profile.averageRating?.toFixed(1)} / 5 · ${resource.data.reviews.length} reviews` : 'No reviews yet'}</Text></Card>
      {resource.data?.reviews.map(review => <Card key={review.id}><Text style={ui.heading}>{review.rating} / 5</Text>
        <Text style={ui.muted}>{review.comment}</Text><Text style={ui.caption}>{review.reviewer?.username} · {formatDate(review.createdAt)}</Text></Card>)}
    </ResourceState>
  </Page>;
}
