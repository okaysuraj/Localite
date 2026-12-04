import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { submitReport } from '../../services/api';
import { useAction } from '../../hooks/useResource';
import { Action, Field, Page, ui } from '../../components/ui/Screen';
export default function ReportScreen({ navigation, route }) {
  const event = route.name === 'ReportEvent';
  const targetId = event ? route.params?.eventId : route.params?.userId;
  const [reason, setReason] = useState('Safety concern');
  const [details, setDetails] = useState('');
  const action = useAction();
  const send = async () => {
    if (!targetId) { Alert.alert('Choose content first', 'Open the report action from an event or member profile.'); return; }
    const result = await action.run(() => submitReport({ targetType: event ? 'EVENT' : 'USER', targetId, reason, details }));
    if (result.ok) Alert.alert('Report submitted', 'Your report has been saved for review.', [{ text: 'Done', onPress: () => navigation.goBack() }]);
  };
  return <Page title={event ? 'Report event' : 'Report member'}>
    <Text style={ui.muted}>Share what happened so the moderation team can review it.</Text>
    {['Safety concern', 'Spam', 'Harassment', 'Misleading information', 'Other'].map(value =>
      <Action key={value} secondary={reason !== value} title={value} onPress={() => setReason(value)} />)}
    <Field label="Details" value={details} onChangeText={setDetails} multiline maxLength={255} placeholder="What should the team know?" />
    <Action title="Submit report" busy={action.busy} disabled={!targetId || !details.trim()} onPress={send} />
  </Page>;
}
