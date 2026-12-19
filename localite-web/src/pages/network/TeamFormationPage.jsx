import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { assignTeam, getEventById, getEventRsvps, submitMatchResult } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Field,
  Page,
  ResourceState,
  SectionHeader,
} from '../../components/UI';

export default function TeamFormationPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const action = useAction();
  const [teamDrafts, setTeamDrafts] = useState({});
  const [winnerId, setWinnerId] = useState('');
  const [loserId, setLoserId] = useState('');
  const [score, setScore] = useState('');
  const [notice, setNotice] = useState('');

  const resource = useResource(async () => {
    const [event, rsvps] = await Promise.all([getEventById(eventId), getEventRsvps(eventId)]);
    return { event, rsvps };
  }, [eventId]);

  const participants = (resource.data?.rsvps || []).filter((r) =>
    ['GOING', 'ATTENDED'].includes(r.status),
  );

  const saveTeam = async (userId) => {
    const team = (teamDrafts[userId] || '').trim();
    if (!team) {
      action.setError('Enter a team name.');
      return;
    }
    setNotice('');
    const res = await action.run(() => assignTeam(eventId, userId, team));
    if (res.ok) {
      setNotice('Team updated.');
      await resource.reload();
    }
  };

  const recordResult = async (e) => {
    e.preventDefault();
    setNotice('');
    if (!winnerId || !loserId || winnerId === loserId || !score.trim()) {
      action.setError('Select a different winner and loser, and enter a score.');
      return;
    }
    const res = await action.run(() =>
      submitMatchResult({
        eventId,
        winnerId: Number(winnerId),
        loserId: Number(loserId),
        score: score.trim(),
      }),
    );
    if (res.ok) {
      setNotice('Match result saved to the leaderboard.');
      setScore('');
    }
  };

  return (
    <Page
      maxWidth="max-w-3xl"
      eyebrow={resource.data?.event?.title || 'TEAMS & RESULTS'}
      title="Teams & results"
      subtitle="Assign participants to teams and submit confirmed match outcomes."
    >
      {action.error && <ErrorBanner message={action.error} />}
      {notice && (
        <div className="rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          {notice}
        </div>
      )}

      <ResourceState resource={resource}>
        <SectionHeader title="Assign teams" />
        <div className="space-y-2.5">
          {participants.length === 0 ? (
            <Card>
              <p className="text-sm text-fg-muted">
                No confirmed participants yet. Once members join, you can assign their teams here.
              </p>
            </Card>
          ) : (
            participants.map((rsvp) => {
              const personId = rsvp.user?.id || rsvp.userId;
              const name = rsvp.user?.username || rsvp.username || 'Member';
              return (
                <Card key={personId} className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-fg">{name}</p>
                    {rsvp.team && (
                      <div className="mt-1">
                        <Badge tone="neutral">{rsvp.team}</Badge>
                      </div>
                    )}
                  </div>
                  <input
                    placeholder="Team name"
                    value={teamDrafts[personId] ?? rsvp.team ?? ''}
                    onChange={(e) =>
                      setTeamDrafts((prev) => ({ ...prev, [personId]: e.target.value }))
                    }
                    className="w-40 rounded-input border border-border bg-surface px-3 py-2 text-sm text-fg"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    busy={action.busy}
                    onClick={() => saveTeam(personId)}
                  >
                    Save
                  </Button>
                </Card>
              );
            })
          )}
        </div>

        <SectionHeader title="Submit match result" />
        <Card>
          <form onSubmit={recordResult} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-fg">Winner</span>
                <select
                  value={winnerId}
                  onChange={(e) => setWinnerId(e.target.value)}
                  className="w-full rounded-input border border-border bg-surface px-3 py-2.5 text-sm text-fg"
                >
                  <option value="">Select winner</option>
                  {participants.map((r) => {
                    const pid = r.user?.id || r.userId;
                    return (
                      <option key={pid} value={pid}>
                        {r.user?.username || r.username}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-fg">Loser</span>
                <select
                  value={loserId}
                  onChange={(e) => setLoserId(e.target.value)}
                  className="w-full rounded-input border border-border bg-surface px-3 py-2.5 text-sm text-fg"
                >
                  <option value="">Select loser</option>
                  {participants.map((r) => {
                    const pid = r.user?.id || r.userId;
                    return (
                      <option key={pid} value={pid}>
                        {r.user?.username || r.username}
                      </option>
                    );
                  })}
                </select>
              </label>
            </div>
            <Field
              label="Score"
              placeholder="e.g. 6-4, 6-3"
              maxLength={80}
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
            <Button type="submit" busy={action.busy}>
              Submit result to leaderboard
            </Button>
          </form>
        </Card>
      </ResourceState>
    </Page>
  );
}
