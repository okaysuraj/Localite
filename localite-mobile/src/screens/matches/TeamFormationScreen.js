import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { assignTeam, getEventById, getEventRsvps, submitMatchResult } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { Action, Card, Field, Heading, Page, ResourceState, ui } from '../../components/ui/Screen';
export default function TeamFormationScreen({ route }) {
  const eventId = route.params?.eventId;
  const [teams, setTeams] = useState({});
  const [winner, setWinner] = useState(null);
  const [loser, setLoser] = useState(null);
  const [score, setScore] = useState('');
  const action = useAction();
  const resource = useResource(async () => {
    if (!eventId) throw new Error('Open teams from an event you organize.');
    const [event, rsvps] = await Promise.all([getEventById(eventId), getEventRsvps(eventId)]);
    return { event, players: rsvps.filter(item => ['GOING', 'ATTENDED'].includes(item.status)) };
  }, [eventId]);
  const saveTeam = async player => {
    const team = (teams[player.user.id] ?? player.team ?? '').trim();
    if ((await action.run(() => assignTeam(eventId, player.user.id, team))).ok) await resource.reload();
  };
  const result = async () => {
    const response = await action.run(() => submitMatchResult({ eventId, winnerId: winner, loserId: loser, score }));
    if (response.ok) Alert.alert('Result saved', 'The result is recorded and the leaderboard is updated.');
  };
  return <Page title="Teams and results">
    <ResourceState resource={resource}>
      <Heading>{resource.data?.event.title}</Heading>
      {resource.data?.players.map(player => <Card key={player.id}><Heading>{player.user.username}</Heading>
        <Field label="Team" value={teams[player.user.id] ?? player.team ?? ''} maxLength={80}
          onChangeText={value => setTeams(current => ({ ...current, [player.user.id]: value }))} />
        <Action secondary title="Save team" busy={action.busy} onPress={() => saveTeam(player)} />
        <View style={ui.row}><Action title="Winner" secondary={winner !== player.user.id} onPress={() => { setWinner(player.user.id); if (loser === player.user.id) setLoser(null); }} />
          <Action title="Opponent" secondary={loser !== player.user.id} onPress={() => { setLoser(player.user.id); if (winner === player.user.id) setWinner(null); }} /></View>
      </Card>)}
      <Field label="Final score" value={score} onChangeText={setScore} placeholder="Enter the confirmed score" maxLength={80} />
      <Text style={ui.muted}>Only the organizer can save teams or publish one final result per event.</Text>
      <Action title="Publish result" disabled={!winner || !loser || !score.trim()} busy={action.busy} onPress={result} />
    </ResourceState>
  </Page>;
}
