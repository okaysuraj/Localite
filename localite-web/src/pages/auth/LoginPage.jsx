import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, GoogleLogo, Eye, EyeSlash } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, ErrorBanner, Field, Page } from '../../components/UI';

export default function LoginPage() {
  const { login, loginWithGoogle, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !password) {
      setError('Enter your email address and password.');
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setGoogleBusy(true);
    try {
      const res = await loginWithGoogle();
      if (res?.success) navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not sign in with Google.');
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleReset = async () => {
    setError('');
    setNotice('');
    try {
      await resetPassword(email);
      setNotice('If an account exists for that email, a password reset link has been sent.');
    } catch (err) {
      setError(err.message || 'Could not send reset email.');
    }
  };

  return (
    <Page
      maxWidth="max-w-md"
      eyebrow="WELCOME BACK"
      title="Good to see you."
      subtitle="Pick up where your neighborhood left off."
    >
      <ErrorBanner message={error} />
      {notice && (
        <div className="rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          {notice}
        </div>
      )}
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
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
                autoComplete="current-password"
                placeholder="Your password"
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
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleReset}
              className="font-semibold text-accent hover:text-accent-hover"
            >
              Forgot password?
            </button>
            <Link to="/verify-email" className="font-semibold text-fg-muted hover:text-fg">
              Resend verification
            </Link>
          </div>
          <Button type="submit" className="w-full" busy={busy} disabled={googleBusy}>
            Sign in <ArrowRight size={16} />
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
        New to Localite?{' '}
        <Link to="/signup" className="font-semibold text-accent hover:text-accent-hover">
          Create an account
        </Link>
      </p>
    </Page>
  );
}
