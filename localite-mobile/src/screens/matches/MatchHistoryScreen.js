import { Text } from 'react-native';
import { getMatchHistory } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useResource } from '../../hooks/useResource';
import { Card, Heading, Page, ResourceState, formatDate, ui } from '../../components/ui/Screen';
export default function MatchHistoryScreen() {
  const { user } = useAuth();
  const resource = useResource(() => getMatchHistory(user.id), [user?.id]);
  return <Page title="Match history" refresh={resource.reload} loading={resource.loading}>
    <ResourceState resource={resource} empty={resource.data?.length === 0 ? { title: 'No results yet', detail: 'Confirmed results from your organizers will appear here.' } : null}>
      {resource.data?.map(result => <Card key={result.id}><Heading>{result.eventTitle}</Heading><Text style={ui.caption}>{result.category} · {formatDate(result.date)}</Text>
        <Text style={ui.muted}>{result.winner} won against {result.loser}</Text><Text style={ui.heading}>{result.score}</Text></Card>)}
    </ResourceState>
  </Page>;
}
