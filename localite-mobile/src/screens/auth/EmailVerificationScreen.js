import { useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useAction } from '../../hooks/useResource';
import { Page, Card, Heading, Action, Field, ui } from '../../components/ui/Screen';
import { Text } from 'react-native';
export default function EmailVerificationScreen({ navigation, route }) {
  const { resendVerification } = useAuth();
  const [email, setEmail] = useState(route.params?.email || '');
  const [password, setPassword] = useState('');
  const action = useAction();
  const resend = async () => {
    const result = await action.run(() => resendVerification(email, password));
    if (result.ok) Alert.alert('Email verification', result.value);
  };
  return <Page title="Verify your email">
    <Card><Heading>Open the link in your inbox</Heading><Text style={ui.muted}>Verification uses the secure link sent by Firebase. After opening it, return here and sign in.</Text></Card>
    <Field label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
    <Field label="Password" hint="Required to resend your verification link." value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
    <Action secondary title="Resend verification link" busy={action.busy} onPress={resend} />
    <Action title="Back to sign in" onPress={() => navigation.navigate('Login')} />
  </Page>;
}
