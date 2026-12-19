import { Link } from 'react-router-dom';
import { Compass } from '@phosphor-icons/react';
import { Button, EmptyState, Page } from '../../components/UI';

export default function NotFoundPage() {
  return (
    <Page maxWidth="max-w-lg" title="Page not found">
      <EmptyState
        icon={Compass}
        title="We could not find that page"
        detail="The link may have moved or expired."
      />
      <div className="flex justify-center">
        <Link to="/events">
          <Button>Back to Explore</Button>
        </Link>
      </div>
    </Page>
  );
}
