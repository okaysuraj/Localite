import { Link } from 'react-router-dom';
import { CalendarBlank, ChatCircleDots, MapPin, ShieldCheck, ArrowRight } from '@phosphor-icons/react';
import { Button, Card } from '../../components/UI';

const FEATURES = [
  {
    icon: CalendarBlank,
    title: 'Gatherings worth showing up for',
    detail: 'Discover neighborhood sports, clubs, and meetups — or host your own with waitlists, QR passes, and check-ins.',
  },
  {
    icon: ChatCircleDots,
    title: 'Real-time conversations',
    detail: 'Direct messages and event group chats with live updates, images, voice notes, and location pins.',
  },
  {
    icon: MapPin,
    title: 'Find people nearby',
    detail: 'Filter events within 10 km, coordinate teams, and share live event locations only when you choose to.',
  },
  {
    icon: ShieldCheck,
    title: 'Safety built in',
    detail: 'Trusted contacts, privacy toggles, member blocking, reporting, and honest account controls.',
  },
];

export default function WelcomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="mb-3 text-xs font-semibold tracking-[0.14em] text-accent uppercase">
          LOCALITE
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-fg sm:text-5xl">
          Good things, nearby.
        </h1>
        <p className="mt-4 text-base text-fg-muted sm:text-lg">
          Find your people, join local gatherings and matches, and keep every plan in one calm place.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/signup">
            <Button size="lg">
              Create account <ArrowRight size={18} />
            </Button>
          </Link>
          <Link to="/events">
            <Button variant="secondary" size="lg">
              Explore gatherings
            </Button>
          </Link>
        </div>
        <p className="mt-4 text-sm text-fg-muted">
          Already part of the circle?{' '}
          <Link to="/login" className="font-semibold text-accent hover:text-accent-hover">
            Sign in
          </Link>
        </p>
      </div>

      <div className="mt-14 grid gap-4 sm:grid-cols-2">
        {FEATURES.map(({ icon: Icon, title, detail }) => (
          <Card key={title} className="flex gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-subtle text-accent">
              <Icon size={22} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-fg">{title}</h2>
              <p className="mt-1 text-sm text-fg-muted">{detail}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
