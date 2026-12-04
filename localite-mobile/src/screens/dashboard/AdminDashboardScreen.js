import { Alert, Text } from 'react-native';
import { banUser, getAdminAnalytics, getAdminReports } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { Action, Card, Heading, Page, ResourceState, ui } from '../../components/ui/Screen';
export default function AdminDashboardScreen({ navigation }) {
  const action = useAction();
  const resource = useResource(async () => {
    const [stats, reports] = await Promise.all([getAdminAnalytics(), getAdminReports()]); return { stats, reports };
  });
  const ban = report => Alert.alert('Suspend this account?', 'The reported member will lose application access.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Suspend', style: 'destructive', onPress: async () => {
      if ((await action.run(() => banUser(report.targetId))).ok) await resource.reload();
    } },
  ]);
  return <Page title="Admin dashboard" refresh={resource.reload} loading={resource.loading}>
    <ResourceState resource={resource}>
      <Card><Heading>{resource.data?.stats.totalUsers} members</Heading><Text style={ui.muted}>{resource.data?.stats.totalEvents} events · {resource.data?.stats.pendingReports} pending reports</Text></Card>
      {resource.data?.reports.map(report => <Card key={report.id}><Heading>{report.reason}</Heading><Text style={ui.muted}>{report.details}</Text>
        <Text style={ui.caption}>{report.targetType} · {report.targetId} · {report.status}</Text>
        <Action secondary title="Open reported content" onPress={() => navigation.navigate(report.targetType === 'USER' ? 'PublicProfile' : 'EventDetail',
          report.targetType === 'USER' ? { userId: report.targetId } : { eventId: report.targetId })} />
        {report.targetType === 'USER' ? <Action danger title="Suspend member" busy={action.busy} onPress={() => ban(report)} /> : null}
      </Card>)}
    </ResourceState>
  </Page>;
}
