import { Alert, Text } from 'react-native';
import * as Location from 'expo-location';
import { addSafetyContact, getConnections, getReports, getSafetyAlerts, getSafetyContacts, removeSafetyContact, triggerPanic } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { Action, Card, Heading, Page, ResourceState, formatDate, ui } from '../../components/ui/Screen';
export default function SafetyCenterScreen() {
  const action = useAction();
  const resource = useResource(async () => {
    const [contacts, connections, alerts, reports] = await Promise.all([getSafetyContacts(), getConnections(), getSafetyAlerts(), getReports()]);
    return { contacts, connections, alerts, reports };
  });
  const changeContact = async (id, remove) => {
    if ((await action.run(() => remove ? removeSafetyContact(id) : addSafetyContact(id))).ok) await resource.reload();
  };
  const record = () => Alert.alert('Send a safety alert?', 'Your selected contacts will receive a Localite notification. This does not call emergency services.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Send alert', onPress: async () => {
      const result = await action.run(async () => {
        let coords = null;
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.granted) {
          try { coords = (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })).coords; }
          catch { /* An alert can be sent without a location; no replacement coordinates are invented. */ }
        }
        return triggerPanic(coords?.latitude ?? null, coords?.longitude ?? null);
      });
      if (result.ok) { Alert.alert('Alert saved', result.value.message); await resource.reload(); }
    } },
  ]);
  return <Page title="Safety center" refresh={resource.reload} loading={resource.loading}>
    <Card><Heading>Reach your trusted connections</Heading><Text style={ui.muted}>Choose up to five accepted connections. Alerts are saved in Localite and device notifications are queued for those members.</Text>
      <Text style={ui.muted}>Delivery depends on their device and notification preferences. Localite does not call emergency services.</Text></Card>
    <ResourceState resource={resource}>
      <Heading>Your safety contacts</Heading>
      {resource.data?.contacts.length ? resource.data.contacts.map(person => <Card key={person.id}><Text style={ui.heading}>{person.username}</Text>
        <Action secondary title="Remove safety contact" busy={action.busy} onPress={() => changeContact(person.id, true)} /></Card>) :
        <Text style={ui.muted}>No contacts selected. Accept a connection request in Messages to add someone.</Text>}
      {resource.data?.connections.filter(person => !resource.data.contacts.some(contact => contact.id === person.id)).map(person =>
        <Action key={person.id} secondary title={`Add ${person.username}`} busy={action.busy} onPress={() => changeContact(person.id, false)} />)}
      <Action danger title="Send safety alert" busy={action.busy} disabled={!resource.data?.contacts.length} onPress={record} />
      <Heading>Safety alerts</Heading>
      {resource.data?.alerts.length ? resource.data.alerts.map(alert => <Card key={alert.id}>
        <Text style={ui.heading}>{alert.user?.username || 'Account'} · {alert.status === 'DISPATCHED' ? 'Legacy alert record' : 'Recorded'}</Text>
        <Text style={ui.muted}>{formatDate(alert.createdAt)}</Text><Text selectable style={ui.caption}>{alert.latitude != null && alert.longitude != null ?
          `${alert.latitude.toFixed(5)}, ${alert.longitude.toFixed(5)}` : 'Location unavailable'}</Text></Card>) :
        <Text style={ui.muted}>No safety alerts have been shared with you.</Text>}
      <Heading>Your reports</Heading>{resource.data?.reports.map(report => <Card key={report.id}><Text style={ui.heading}>{report.reason}</Text>
        <Text style={ui.muted}>{report.details}</Text><Text style={ui.caption}>{report.status} · {formatDate(report.reportedAt)}</Text></Card>)}
      {!resource.data?.reports.length ? <Text style={ui.muted}>No reports submitted.</Text> : null}
    </ResourceState>
  </Page>;
}
