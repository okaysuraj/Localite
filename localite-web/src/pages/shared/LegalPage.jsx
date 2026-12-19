import { Card, Page } from '../../components/UI';

const SECTIONS = {
  privacy: {
    title: 'Privacy Policy',
    eyebrow: 'LEGAL',
    subtitle: 'How Localite handles your account, location, and event data.',
    items: [
      [
        'Information we collect',
        'When you create an account, we store your display name, email address, optional profile details, event RSVPs, messages, reviews, and safety contacts.',
      ],
      [
        'Authentication & media',
        'Sign-in is managed by Firebase Authentication. Uploaded images and voice notes are stored privately and served only to authorized participants.',
      ],
      [
        'Location sharing',
        'Location is used only when you filter nearby events, attach a pin in chat, trigger a safety alert, or explicitly start live event tracking. Live tracking stops when you leave the screen or stop sharing.',
      ],
      [
        'Privacy controls & deletion',
        'You can switch profile visibility, live activity, push preferences, and block members from Settings. You can permanently delete your account from Account Settings after re-authenticating.',
      ],
      [
        'Safety & third parties',
        'Localite does not sell your personal information. Safety alerts notify your chosen trusted contacts and do not contact emergency services.',
      ],
    ],
  },
  terms: {
    title: 'Terms of Service',
    eyebrow: 'LEGAL',
    subtitle: 'Rules for participating in events and conversations on Localite.',
    items: [
      [
        'Eligibility & accounts',
        'Use accurate information and verify your email address before joining events or messaging members. You are responsible for keeping your credentials secure.',
      ],
      [
        'Events & RSVPs',
        'Organizers set event rules, capacity, and visibility. Waitlisted requests require organizer approval. Paid ticketing is currently unavailable and no payments are charged.',
      ],
      [
        'Community conduct',
        'Respect other members in gatherings and chats. Harassment, impersonation, spam, or unsafe behavior may result in content removal or account suspension.',
      ],
      [
        'Safety alerts',
        'Trusted-circle alerts send in-app and push notifications when available. Always contact local emergency services directly in an emergency.',
      ],
      [
        'Availability & updates',
        'Features may evolve over time. Continued use of Localite after updates means you accept the revised terms.',
      ],
    ],
  },
};

export default function LegalPage({ mode = 'terms' }) {
  const doc = SECTIONS[mode === 'privacy' ? 'privacy' : 'terms'];
  return (
    <Page maxWidth="max-w-3xl" eyebrow={doc.eyebrow} title={doc.title} subtitle={doc.subtitle}>
      {doc.items.map(([heading, body]) => (
        <Card key={heading} className="space-y-1.5">
          <h2 className="text-base font-semibold text-fg">{heading}</h2>
          <p className="text-sm leading-relaxed text-fg-muted">{body}</p>
        </Card>
      ))}
    </Page>
  );
}
