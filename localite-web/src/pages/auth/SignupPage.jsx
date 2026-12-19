import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, GoogleLogo, Eye, EyeSlash } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, ErrorBanner, Field, Page } from '../../components/UI';

export default function SignupPage() {
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!agreeTerms) {
      setError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }
    if (!username.trim() || !email.trim() || !password) {
      setError('Add your name, email address, and a password.');
      return;
    }
    setBusy(true);
    try {
      const res = await register(username.trim(), email.trim(), password);
      if (res?.success) setNotice(res.message);
    } catch (err) {
      setError(err.message || 'Could not create your account.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    if (!agreeTerms) {
      setError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }
    setGoogleBusy(true);
    try {
      const res = await loginWithGoogle(username.trim() || undefined);
      if (res?.success) navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not sign in with Google.');
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <Page
      maxWidth="max-w-md"
      eyebrow="JOIN LOCALITE"
      title="Make yourself at home."
      subtitle="Meet the people who make your neighborhood yours."
    >
      <ErrorBanner message={error} />
      {notice && (
        <div className="space-y-2 rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          <p>{notice}</p>
          <Link to="/login" className="inline-block font-semibold underline">
            Back to sign in
          </Link>
        </div>
      )}
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            label="Your name"
            autoComplete="name"
            placeholder="What should we call you?"
            maxLength={80}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={busy || googleBusy}
          />
          <Field
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy || googleBusy}
          />
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-fg">Password</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Choose a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy || googleBusy}
                className="w-full rounded-input border border-border bg-surface px-3.5 py-2.5 pr-11 text-sm text-fg placeholder:text-fg-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:bg-bg-subtle"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-fg-muted hover:text-fg"
              >
                {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <label className="flex items-start gap-2.5 text-xs text-fg-muted">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              disabled={busy || googleBusy}
              className="mt-0.5 h-4 w-4 rounded accent-[#176B4B]"
            />
            <span>
              I agree to the{' '}
              <Link to="/terms" className="font-semibold text-accent hover:underline">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="font-semibold text-accent hover:underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          <Button type="submit" className="w-full" busy={busy} disabled={googleBusy}>
            Create account <ArrowRight size={16} />
          </Button>
        </form>
      </Card>

      <div className="text-center text-xs text-fg-muted">or continue with</div>
      <Button
        variant="secondary"
        className="w-full"
        busy={googleBusy}
        disabled={busy}
        onClick={handleGoogle}
      >
        <GoogleLogo size={18} weight="bold" /> Continue with Google
      </Button>

      <p className="text-center text-sm text-fg-muted">
        Already part of the circle?{' '}
        <Link to="/login" className="font-semibold text-accent hover:text-accent-hover">
          Sign in
        </Link>
      </p>
    </Page>
  );
}
