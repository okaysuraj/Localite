import { Alert, Text } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useAction } from '../../hooks/useResource';
import { Page, Card, Heading, Action, ui } from '../../components/ui/Screen';
export default function AccountSettingsScreen({ navigation }) {
  const { user, resetPassword } = useAuth();
  const action = useAction();
  return <Page title="Account">
    <Card><Heading>{user?.username}</Heading><Text selectable style={ui.muted}>{user?.email}</Text>
      <Text style={ui.muted}>{user?.phoneNumber || 'No phone number added'}</Text><Text style={ui.caption}>Phone number is private. Adding a number does not verify it.</Text></Card>
    <Action secondary title="Edit account details" onPress={() => navigation.navigate('EditProfile')} />
    <Action secondary title="Send password reset email" busy={action.busy} onPress={async () => {
      if ((await action.run(() => resetPassword(user.email))).ok) Alert.alert('Check your email', 'If password sign-in is available, you will receive a reset link.');
    }} />
    <Action danger title="Delete your account" onPress={() => navigation.navigate('LogoutDeleteAccount')} />
  </Page>;
}
