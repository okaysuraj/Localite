import { Text } from 'react-native';
import { auth } from '../../firebase';
import { Page, Card, Heading, ui } from '../../components/ui/Screen';
export default function VerificationCenterScreen() {
  return <Page title="Verification">
    <Card><Heading>Email</Heading><Text style={ui.muted}>{auth.currentUser?.emailVerified ? 'Your email is verified by Firebase.' : 'Verify your email before using Localite.'}</Text></Card>
    <Card><Heading>Identity documents</Heading><Text style={ui.muted}>Document verification is not available. Localite does not award identity verification for uploading a photo.</Text></Card>
    <Card><Heading>Phone number</Heading><Text style={ui.muted}>Phone verification is not available in the mobile app yet. A number added to your profile remains unverified.</Text></Card>
  </Page>;
}
