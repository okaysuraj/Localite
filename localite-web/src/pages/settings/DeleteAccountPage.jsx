import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { deleteAccount } from '../../services/api';
import { useAction } from '../../hooks/useResource';
import { Button, Card, ErrorBanner, Field, Page } from '../../components/UI';

export default function DeleteAccountPage() {
  const { reauthenticate, logout } = useAuth();
  const navigate = useNavigate();
  const action = useAction();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const hasPassword = !!auth.currentUser?.providerData?.some((p) => p.providerId === 'password');

  const handleDelete = async (e) => {
    e.preventDefault();
    if (confirmation.trim() !== 'DELETE') {
      action.setError('Type DELETE to confirm account deletion.');
      return;
    }
    const res = await action.run(async () => {
      await reauthenticate(password);
      await deleteAccount();
      await logout();
    });
    if (res.ok) navigate('/', { replace: true });
  };

  return (
    <Page
      maxWidth="max-w-lg"
      eyebrow="DANGER ZONE"
      title="Delete account"
      subtitle="This permanently anonymizes your profile and removes access. Past safety records are retained as required."
    >
      {action.error && <ErrorBanner message={action.error} />}
      <Card>
        <form onSubmit={handleDelete} className="space-y-4">
          {hasPassword && (
            <Field
              label="Current password"
              type="password"
              placeholder="Confirm your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
          <Field
            label="Type DELETE to confirm"
            placeholder="DELETE"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
          <Button
            type="submit"
            variant="danger"
            className="w-full"
            busy={action.busy}
            disabled={confirmation.trim() !== 'DELETE'}
          >
            Permanently delete account
          </Button>
        </form>
      </Card>
    </Page>
  );
}
