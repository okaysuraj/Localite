import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { checkInAttendee } from '../../services/api';
import { Action, Page, ui } from '../../components/ui/Screen';
export default function ScannerScreen({ route, navigation }) {
  const eventId = route.params?.eventId;
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const scan = async ({ data }) => {
    if (scanned) return;
    setScanned(true);
    try {
      const ticket = JSON.parse(data);
      if (!eventId || String(ticket.eventId) !== String(eventId) || typeof ticket.ticketId !== 'string') throw new Error('This is not an entry pass for this event.');
      const result = await checkInAttendee(eventId, ticket.ticketId);
      Alert.alert('Check-in confirmed', result.message || 'The attendee is checked in.', [
        { text: 'Scan another', onPress: () => setScanned(false) }, { text: 'Done', onPress: () => navigation.goBack() },
      ]);
    } catch (error) { Alert.alert('Could not check in', error.message || 'Invalid QR code.', [{ text: 'Try again', onPress: () => setScanned(false) }]); }
  };
  return <Page title="Scan an entry pass" scroll={false}>
    {!eventId ? <Text style={ui.error}>Choose an event from attendee management first.</Text> : !permission?.granted ?
      <View style={{ padding: 20 }}><Text style={ui.muted}>Camera access is required to read entry passes.</Text>
        <Action title="Allow camera access" onPress={requestPermission} /></View> :
      <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={scanned ? undefined : scan} />}
  </Page>;
}
