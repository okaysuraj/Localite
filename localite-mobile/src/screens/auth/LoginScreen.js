import { useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import { Action, Card, Field, IconButton, Page, ui } from '../../components/ui/Screen';
import { Touch } from '../../components/ui/Touch';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const inFlight = useRef(false);
  const busy = loading || googleLoading;
  const { login, loginWithGoogle, resetPassword } = useAuth();
  const perform = async (kind, operation) => {
    if (inFlight.current) return;
    inFlight.current = true;
    (kind === 'google' ? setGoogleLoading : setLoading)(true);
    try { await operation(); }
    catch (error) { Alert.alert(kind === 'google' ? 'Google sign-in' : 'Sign in', error.message || 'Please try again.'); }
    finally { setLoading(false); setGoogleLoading(false); inFlight.current = false; }
  };
  const handleLogin = () => {
    if (!email.trim() || !password) { Alert.alert('A little more information', 'Enter your email address and password.'); return; }
    void perform('password', () => login(email.trim(), password));
  };
  const handleReset = () => perform('password', async () => {
    await resetPassword(email);
    Alert.alert('Check your email', 'If an account exists for that address, you will receive a password reset link.');
  });
  return <Page title="Welcome back." subtitle="Your local circle is right here." eyebrow="LOCALITE">
    <Card>
      <Field label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none"
        autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" editable={!busy} />
      <Field label="Password" value={password} onChangeText={setPassword} placeholder="Your password" secureTextEntry={!showPassword}
        autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" editable={!busy}
        onSubmitEditing={handleLogin} returnKeyType="go"
        accessory={<IconButton icon={showPassword ? 'eye-off-outline' : 'eye-outline'} label={showPassword ? 'Hide password' : 'Show password'}
          onPress={() => setShowPassword(value => !value)} />} />
      <Touch disabled={busy} onPress={handleReset} style={{ minHeight: 44, alignSelf: 'flex-end', justifyContent: 'center', marginTop: -14 }}>
        <Text style={ui.link}>Forgot password?</Text>
      </Touch>
      <Action title="Sign in" icon="arrow-forward" busy={loading} disabled={googleLoading} onPress={handleLogin} />
    </Card>
    <View style={{ alignItems: 'center', paddingVertical: 12 }}><Text style={ui.caption}>or continue with</Text></View>
    <GoogleSignInButton onPress={() => perform('google', loginWithGoogle)} busy={googleLoading} disabled={loading} />
    <Touch onPress={() => navigation.navigate('EmailVerification', { email })} disabled={busy}
      style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center', marginTop: 12 }}>
      <Text style={ui.link}>Resend verification email</Text>
    </Touch>
    <View style={{ marginTop: 28, alignItems: 'center', gap: 4 }}>
      <Text style={ui.muted}>New around here?</Text>
      <Touch disabled={busy} onPress={() => navigation.navigate('Signup')} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={ui.link}>Create an account</Text>
      </Touch>
    </View>
  </Page>;
}
