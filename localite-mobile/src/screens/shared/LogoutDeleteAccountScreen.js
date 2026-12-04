import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { auth } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { deleteAccount } from '../../services/api';
import { useAction } from '../../hooks/useResource';
import { Action, Card, Field, Heading, Page, ui } from '../../components/ui/Screen';
export default function LogoutDeleteAccountScreen() {
  const { logout, reauthenticate } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const action = useAction();
  const passwordAccount = auth.currentUser?.providerData.some(provider => provider.providerId === 'password');
  const remove = () => Alert.alert('Delete your account?', 'This removes access immediately and queues deletion of your Firebase sign-in. Shared history keeps an anonymous owner.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Delete account', style: 'destructive', onPress: () => action.run(async () => {
      await reauthenticate(password); await deleteAccount(); await logout();
    }) },
  ]);
  return <Page title="Delete account">
    <Card><Heading>This cannot be undone</Heading><Text style={ui.muted}>Your profile and sign-in will be removed. Existing shared event and message history keeps a "Deleted account" label so other members retain their records.</Text></Card>
    {passwordAccount ? <Field label="Current password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" /> : <Text style={ui.muted}>Google will ask you to confirm your identity.</Text>}
    <Field label="Type DELETE to confirm" value={confirmation} onChangeText={setConfirmation} autoCapitalize="characters" autoCorrect={false} />
    <Action danger title="Delete account" busy={action.busy} disabled={confirmation !== 'DELETE'} onPress={remove} />
  </Page>;
}
