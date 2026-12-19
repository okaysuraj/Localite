import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Key, Trash } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { useAction } from '../../hooks/useResource';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  GroupedList,
  Page,
  SettingRow,
} from '../../components/UI';

export default function AccountSettingsPage() {
  const { user, resetPassword, logout } = useAuth();
  const navigate = useNavigate();
  const action = useAction();
  const [notice, setNotice] = useState('');

  const sendReset = async () => {
    setNotice('');
    const res = await action.run(() => resetPassword(user?.email || ''));
    if (res.ok) setNotice('If your account uses a password, a reset email has been sent.');
  };

  return (
    <Page maxWidth="max-w-2xl" eyebrow="ACCOUNT" title="Account settings">
      {action.error && <ErrorBanner message={action.error} />}
      {notice && (
        <div className="rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          {notice}
        </div>
      )}

      <Card className="space-y-2">
        <p className="text-xs font-semibold tracking-wide text-fg-muted uppercase">Signed in as</p>
        <p className="text-base font-semibold text-fg">{user?.username}</p>
        <p className="text-sm text-fg-muted">{user?.email}</p>
        <div className="pt-1">
          <Badge tone="accent">Email verified</Badge>
        </div>
      </Card>

      <GroupedList title="Security & data">
        <SettingRow
          icon={Key}
          tone="blue"
          title="Send password reset email"
          detail="Receive a link from Firebase to choose a new password"
          onClick={sendReset}
        />
        <SettingRow
          icon={Trash}
          tone="error"
          title="Delete account"
          detail="Permanently anonymize your profile and remove access"
          last
          onClick={() => navigate('/settings/delete-account')}
        />
      </GroupedList>

      <Button
        variant="secondary"
        className="w-full"
        onClick={async () => {
          await logout();
          navigate('/login', { replace: true });
        }}
      >
        Sign out
      </Button>
    </Page>
  );
}
