import { useState } from 'react';
import { getBlockedUsers, getCurrentUser, unblockUser, updateProfile } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useAction, useResource } from '../../hooks/useResource';
import {
  Button,
  Card,
  ErrorBanner,
  LoadingState,
  Page,
  SectionHeader,
  Toggle,
} from '../../components/UI';

export default function PreferencesPage({ mode = 'notifications' }) {
  const isPrivacy = mode === 'privacy';
  const { cacheProfile } = useAuth();
  const action = useAction();
  const profile = useResource(getCurrentUser);
  const blocked = useResource(
    () => (isPrivacy ? getBlockedUsers() : Promise.resolve([])),
    [isPrivacy],
    [],
  );
  const [draft, setDraft] = useState(null);
  const [notice, setNotice] = useState('');

  const form =
    draft ||
    (profile.data
      ? {
          publicProfile: profile.data.publicProfile ?? true,
          liveActivity: profile.data.liveActivity ?? true,
          preciseLocation: profile.data.preciseLocation ?? false,
          pushInvitations: profile.data.pushInvitations ?? true,
          pushMessages: profile.data.pushMessages ?? true,
          pushLocation: profile.data.pushLocation ?? true,
          safetyAlerts: profile.data.safetyAlerts ?? true,
          emailDigest: profile.data.emailDigest || 'weekly',
        }
      : null);

  const set = (key, value) => setDraft((prev) => ({ ...(prev || form), [key]: value }));

  const save = async () => {
    setNotice('');
    const res = await action.run(() => updateProfile(form));
    if (res.ok && res.value) {
      try {
        cacheProfile(res.value);
      } catch {
        // Ignore stale session error
      }
      setNotice('Preferences saved.');
    }
  };

  const handleUnblock = async (id) => {
    const res = await action.run(() => unblockUser(id));
    if (res.ok) await blocked.reload();
  };

  if (profile.loading || !form) return <LoadingState label="Loading preferences..." />;

  return (
    <Page
      maxWidth="max-w-2xl"
      eyebrow="PREFERENCES"
      title={isPrivacy ? 'Privacy & blocked members' : 'Notifications'}
      subtitle={
        isPrivacy
          ? 'Control how others discover your profile and activity.'
          : 'Choose which updates you want to receive.'
      }
    >
      {(profile.error || action.error) && <ErrorBanner message={profile.error || action.error} />}
      {notice && (
        <div className="rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          {notice}
        </div>
      )}

      <Card className="divide-y divide-border">
        {isPrivacy ? (
          <>
            <Toggle
              label="Public profile"
              description="Allow members to view your bio, interests, and neighborhood."
              checked={form.publicProfile}
              onChange={(v) => set('publicProfile', v)}
            />
            <Toggle
              label="Live activity"
              description="Show events you host in your followers' community feed."
              checked={form.liveActivity}
              onChange={(v) => set('liveActivity', v)}
            />
            <Toggle
              label="Precise location"
              description="Store your preference for exact location sharing."
              checked={form.preciseLocation}
              onChange={(v) => set('preciseLocation', v)}
            />
          </>
        ) : (
          <>
            <Toggle
              label="Invitations & event updates"
              checked={form.pushInvitations}
              onChange={(v) => set('pushInvitations', v)}
            />
            <Toggle
              label="Messages"
              checked={form.pushMessages}
              onChange={(v) => set('pushMessages', v)}
            />
            <Toggle
              label="Location shares"
              checked={form.pushLocation}
              onChange={(v) => set('pushLocation', v)}
            />
            <Toggle
              label="Safety alerts"
              checked={form.safetyAlerts}
              onChange={(v) => set('safetyAlerts', v)}
            />
            <div className="space-y-1.5 py-3">
              <span className="block text-sm font-medium text-fg">Email digest</span>
              <select
                value={form.emailDigest}
                onChange={(e) => set('emailDigest', e.target.value)}
                className="w-full rounded-input border border-border bg-surface px-3 py-2 text-sm text-fg"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="never">Never</option>
              </select>
              <p className="text-xs text-fg-muted">
                Your preference is saved. Email digests are not being delivered yet.
              </p>
            </div>
          </>
        )}
      </Card>

      <Button busy={action.busy} onClick={save}>
        Save preferences
      </Button>

      {isPrivacy && (
        <div className="space-y-3 pt-2">
          <SectionHeader title="Blocked members" />
          {blocked.error && <ErrorBanner message={blocked.error} onRetry={blocked.reload} />}
          {blocked.data?.length ? (
            blocked.data.map((member) => (
              <Card key={member.id} className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-fg">{member.username}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  busy={action.busy}
                  onClick={() => handleUnblock(member.id)}
                >
                  Unblock
                </Button>
              </Card>
            ))
          ) : (
            <Card>
              <p className="text-sm text-fg-muted">You have not blocked anyone.</p>
            </Card>
          )}
        </div>
      )}
    </Page>
  );
}
