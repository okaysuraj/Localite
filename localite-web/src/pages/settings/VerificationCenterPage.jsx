import { CheckCircle, Clock } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { Badge, Card, Page } from '../../components/UI';

export default function VerificationCenterPage() {
  const { user } = useAuth();

  return (
    <Page
      maxWidth="max-w-2xl"
      eyebrow="VERIFICATION"
      title="Verification center"
      subtitle="Account verification status on Localite."
    >
      <Card className="flex items-start gap-3.5">
        <CheckCircle size={24} weight="fill" className="shrink-0 text-accent" />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-fg">Email address</h2>
            <Badge tone="accent">Verified</Badge>
          </div>
          <p className="text-sm text-fg-muted">{user?.email}</p>
        </div>
      </Card>

      <Card className="flex items-start gap-3.5">
        <Clock size={24} className="shrink-0 text-fg-faint" />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-fg">Identity documents & phone</h2>
            <Badge tone="neutral">Unavailable</Badge>
          </div>
          <p className="text-sm text-fg-muted">
            Document and selfie verification are not enabled yet. Your account will never be marked verified without an approved provider check.
          </p>
        </div>
      </Card>
    </Page>
  );
}
