import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarBlank,
  Camera,
  ChatCircleDots,
  CheckCircle,
  FileText,
  HandPalm,
  Key,
  Lock,
  ShieldCheck,
  SignOut,
  SquaresFour,
  Star,
  Trophy,
  UserCircle,
  Ranking,
} from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { useAction, useResource } from '../../hooks/useResource';
import { getCurrentUser } from '../../services/api';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorBanner,
  GroupedList,
  Page,
  SettingRow,
} from '../../components/UI';

const SECTIONS = [
  {
    title: 'Your community',
    rows: [
      ['Messages', '/messages', ChatCircleDots, 'accent'],
      ['My events', '/my-events', CalendarBlank, 'accent'],
      ['Organizer dashboard', '/dashboard/host', SquaresFour, 'accent'],
    ],
  },
  {
    title: 'Activity',
    rows: [
      ['Your reviews', '/reputation-reviews', Star, 'accent'],
      ['Sports leaderboard', '/leaderboard', Ranking, 'accent'],
      ['Match history', '/matches/history', Trophy, 'accent'],
    ],
  },
  {
    title: 'Preferences & account',
    rows: [
      ['Notifications', '/settings/notifications', Bell, 'blue'],
      ['Privacy & blocked members', '/settings/privacy', HandPalm, 'blue'],
      ['Account', '/settings/account', UserCircle, 'blue'],
    ],
  },
  {
    title: 'Support & safety',
    rows: [
      ['Safety center', '/settings/safety', ShieldCheck, 'accent'],
      ['Verification', '/settings/verification', CheckCircle, 'accent'],
      ['Terms of service', '/terms', FileText, 'accent'],
      ['Privacy policy', '/privacy', Lock, 'accent'],
    ],
  },
];

export default function SettingsHomePage() {
  const { user, logout, cacheProfile } = useAuth();
  const navigate = useNavigate();
  const action = useAction();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const profile = useResource(getCurrentUser, [user?.id]);

  useEffect(() => {
    if (profile.data && profile.data.firebaseUid === user?.uid) {
      try {
        cacheProfile(profile.data);
      } catch {
        // Ignore stale session error
      }
    }
  }, [profile.data, user?.uid, cacheProfile]);

  const current = profile.data || user;
  const badges = Array.isArray(current?.badges)
    ? current.badges.filter((b) => typeof b === 'string')
    : [];

  return (
    <Page
      maxWidth="max-w-2xl"
      title="Your profile"
      subtitle="A little about you. Everything in one place."
    >
      {profile.error && <ErrorBanner message={`${profile.error} Showing your saved profile below.`} />}

      <Card className="flex flex-col items-center gap-3 text-center">
        <button
          type="button"
          onClick={() => navigate('/settings/profile')}
          aria-label="Edit your profile photo"
          className="relative"
        >
          <Avatar user={current} size="xl" />
          <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-accent text-white">
            <Camera size={15} />
          </span>
        </button>
        <div>
          <h2 className="text-2xl font-bold text-fg">{current?.username || 'Your profile'}</h2>
          <p className="text-sm text-fg-muted">{current?.email}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigate('/settings/profile')}>
          Edit profile
        </Button>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        {[
          ['Hosted', current?.eventsHosted],
          ['Attended', current?.eventsAttended],
          ['XP', current?.xp],
        ].map(([label, value]) => (
          <Card key={label} className="py-4 text-center">
            <p className="text-2xl font-bold text-fg tabular-nums">
              {Number.isFinite(Number(value)) ? Number(value) : 0}
            </p>
            <p className="text-xs text-fg-muted">{label}</p>
          </Card>
        ))}
      </div>

      {badges.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {badges.map((badge) => (
            <Badge key={badge} tone="accent">
              {badge}
            </Badge>
          ))}
        </div>
      )}

      {SECTIONS.map((section) => (
        <GroupedList key={section.title} title={section.title}>
          {section.rows.map(([label, path, Icon, tone], index) => (
            <SettingRow
              key={path}
              icon={Icon}
              title={label}
              tone={tone}
              last={index === section.rows.length - 1}
              onClick={() => navigate(path)}
            />
          ))}
        </GroupedList>
      ))}

      {current?.admin === true && (
        <GroupedList title="Administration">
          <SettingRow
            icon={Key}
            title="Admin dashboard"
            tone="orange"
            last
            onClick={() => navigate('/admin')}
          />
        </GroupedList>
      )}

      <Button
        variant="danger-outline"
        className="w-full"
        onClick={() => setConfirmLogout(true)}
      >
        <SignOut size={17} /> Sign out
      </Button>

      <ConfirmDialog
        open={confirmLogout}
        title="Sign out?"
        message="You can sign in again at any time."
        confirmLabel="Sign out"
        danger
        busy={action.busy}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={async () => {
          await action.run(logout);
          setConfirmLogout(false);
          navigate('/login', { replace: true });
        }}
      />
    </Page>
  );
}
