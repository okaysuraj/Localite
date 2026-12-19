import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChatCircleDots, Flag, Prohibit, Star, Trophy, UserMinus, UserPlus } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { useAction, useResource } from '../../hooks/useResource';
import {
  blockUser,
  followUser,
  getFollowingState,
  getUser,
  sendConnectionRequest,
  unfollowUser,
} from '../../services/api';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorBanner,
  GroupedList,
  Page,
  ResourceState,
  SettingRow,
} from '../../components/UI';

export default function PublicProfilePage() {
  const { id } = useParams();
  const userId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const action = useAction();
  const [notice, setNotice] = useState('');
  const [confirmBlock, setConfirmBlock] = useState(false);

  const isMe = !!user?.id && user.id === userId;

  const resource = useResource(async () => {
    const [profile, following] = await Promise.all([
      getUser(userId),
      isMe ? Promise.resolve(false) : getFollowingState(userId),
    ]);
    return { profile, following: Boolean(following) };
  }, [userId, isMe]);

  const profile = resource.data?.profile;
  const following = resource.data?.following;

  const toggleFollow = async () => {
    setNotice('');
    const res = await action.run(() => (following ? unfollowUser(userId) : followUser(userId)));
    if (res.ok) await resource.reload();
  };

  const connect = async () => {
    setNotice('');
    const res = await action.run(() => sendConnectionRequest(userId));
    if (res.ok) setNotice('Connection request sent.');
  };

  const handleBlock = async () => {
    const res = await action.run(() => blockUser(userId));
    setConfirmBlock(false);
    if (res.ok) navigate('/network', { replace: true });
  };

  return (
    <Page maxWidth="max-w-2xl" title={profile?.username || 'Member profile'}>
      {action.error && <ErrorBanner message={action.error} />}
      {notice && (
        <div className="rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          {notice}
        </div>
      )}

      <ResourceState resource={resource}>
        {profile && (
          <>
            <Card className="flex flex-col items-center gap-3 text-center">
              <Avatar user={profile} size="xl" />
              <div>
                <h2 className="text-xl font-bold text-fg">{profile.username}</h2>
                {profile.neighborhood && (
                  <p className="text-sm text-fg-muted">{profile.neighborhood}</p>
                )}
              </div>
              {profile.bio && <p className="max-w-md text-sm text-fg-muted">{profile.bio}</p>}
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {profile.sportsInterests && <Badge tone="accent">{profile.sportsInterests}</Badge>}
                {profile.isVerified && <Badge tone="blue">Verified</Badge>}
                {Number(profile.averageRating) > 0 && (
                  <Badge tone="orange">{Number(profile.averageRating).toFixed(1)} rating</Badge>
                )}
              </div>
              {!isMe && (
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <Button busy={action.busy} onClick={toggleFollow}>
                    {following ? <UserMinus size={16} /> : <UserPlus size={16} />}
                    {following ? 'Unfollow' : 'Follow'}
                  </Button>
                  <Button variant="secondary" busy={action.busy} onClick={connect}>
                    Connect
                  </Button>
                  <Button variant="secondary" onClick={() => navigate(`/messages/${userId}`)}>
                    <ChatCircleDots size={16} /> Message
                  </Button>
                </div>
              )}
            </Card>

            <div className="grid grid-cols-3 gap-3">
              {[
                ['Hosted', profile.eventsHosted],
                ['Attended', profile.eventsAttended],
                ['XP', profile.xp],
              ].map(([label, value]) => (
                <Card key={label} className="py-4 text-center">
                  <p className="text-2xl font-bold text-fg tabular-nums">{Number(value) || 0}</p>
                  <p className="text-xs text-fg-muted">{label}</p>
                </Card>
              ))}
            </div>

            <GroupedList title="Connections & activity">
              <SettingRow
                icon={UserPlus}
                title="Followers"
                onClick={() => navigate(`/profile/${userId}/followers`)}
              />
              <SettingRow
                icon={UserPlus}
                title="Following"
                onClick={() => navigate(`/profile/${userId}/following`)}
              />
              <SettingRow
                icon={Star}
                title="Reviews"
                onClick={() => navigate(`/users/${userId}/reviews`)}
              />
              <SettingRow
                icon={Trophy}
                title="Match history"
                last
                onClick={() => navigate(`/matches/history/${userId}`)}
              />
            </GroupedList>

            {!isMe && (
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => navigate(`/report/user/${userId}`)}>
                  <Flag size={16} /> Report member
                </Button>
                <Button variant="danger-outline" onClick={() => setConfirmBlock(true)}>
                  <Prohibit size={16} /> Block member
                </Button>
              </div>
            )}
          </>
        )}
      </ResourceState>

      <ConfirmDialog
        open={confirmBlock}
        title="Block this member?"
        message="You will no longer be able to message each other or see each other in discovery."
        confirmLabel="Block member"
        danger
        busy={action.busy}
        onCancel={() => setConfirmBlock(false)}
        onConfirm={handleBlock}
      />
    </Page>
  );
}
