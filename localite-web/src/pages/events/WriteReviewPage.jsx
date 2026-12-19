import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Star } from '@phosphor-icons/react';
import { getEventById, submitReview } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { Button, Card, ErrorBanner, Page, TextArea } from '../../components/UI';

export default function WriteReviewPage() {
  const { id, eventId: rawId } = useParams();
  const eventId = Number(id || rawId);
  const navigate = useNavigate();
  const action = useAction();
  const event = useResource(() => getEventById(eventId), [eventId]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await action.run(() => submitReview(eventId, { rating, comment: comment.trim() }));
    if (res.ok) navigate(`/events/${eventId}`, { replace: true });
  };

  return (
    <Page
      maxWidth="max-w-lg"
      eyebrow={event.data?.title || 'REVIEW'}
      title="Review this gathering"
      subtitle="Only checked-in attendees can leave a review for the organizer."
    >
      {action.error && <ErrorBanner message={action.error} />}
      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <span className="block text-sm font-medium text-fg">Rating</span>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`${value} star${value > 1 ? 's' : ''}`}
                  onClick={() => setRating(value)}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                    value <= rating
                      ? 'border-orange/40 bg-orange-subtle text-orange'
                      : 'border-border bg-surface text-fg-faint'
                  }`}
                >
                  <Star size={20} weight={value <= rating ? 'fill' : 'regular'} />
                </button>
              ))}
            </div>
          </div>
          <TextArea
            label="Comment"
            rows={4}
            maxLength={255}
            placeholder="Share what went well or could be improved"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <Button type="submit" className="w-full" busy={action.busy}>
            Submit review
          </Button>
        </form>
      </Card>
    </Page>
  );
}
