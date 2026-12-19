import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EnvelopeSimple } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, ErrorBanner, Field, Page } from '../../components/UI';

export default function EmailVerificationPage() {
  const { resendVerification } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleResend = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const message = await resendVerification(email, password);
      setNotice(message);
    } catch (err) {
      setError(err.message || 'Could not resend verification email.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page
      maxWidth="max-w-md"
      eyebrow="EMAIL VERIFICATION"
      title="Verify your email."
      subtitle="Firebase sends a verification link to your inbox. Open the link, then return to sign in."
    >
      <ErrorBanner message={error} />
      {notice && (
        <div className="rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          {notice}
        </div>
      )}
      <Card>
        <div className="mb-4 flex items-center gap-3 text-sm text-fg-muted">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle text-accent">
            <EnvelopeSimple size={20} />
          </div>
          <p>Didn&apos;t receive the link? Enter your credentials below to send a fresh one.</p>
        </div>
        <form onSubmit={handleResend} className="space-y-4">
          <Field
            label="Email address"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
          />
          <Field
            label="Password"
            type="password"
            placeholder="Your account password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
          />
          <Button type="submit" className="w-full" busy={busy}>
            Resend verification link
          </Button>
        </form>
      </Card>
      <p className="text-center text-sm text-fg-muted">
        <Link to="/login" className="font-semibold text-accent hover:text-accent-hover">
          Back to sign in
        </Link>
      </p>
    </Page>
  );
}
