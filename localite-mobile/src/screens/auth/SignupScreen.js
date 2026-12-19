import { useRef, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import { Action, Card, Field, IconButton, Page, ui, palette } from '../../components/ui/Screen';
import { Touch } from '../../components/ui/Touch';

export default function SignupScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const inFlight = useRef(false);
  const busy = loading || googleLoading;
  const { register, loginWithGoogle } = useAuth();
  const perform = async google => {
    if (inFlight.current) return;
    if (!agreeTerms) { Alert.alert('Before you join', 'Please agree to the Terms of Service and Privacy Policy.'); return; }
    if (!google && (!username.trim() || !email.trim() || !password)) {
      Alert.alert('A little more information', 'Add your name, email address and a password.'); return;
    }
    inFlight.current = true;
    (google ? setGoogleLoading : setLoading)(true);
    try {
      if (google) await loginWithGoogle(username.trim() || undefined);
      else {
        const result = await register(username.trim(), email.trim(), password);
        if (result.success) Alert.alert('Verify your email', result.message, [{ text: 'Back to sign in', onPress: () => navigation.replace('Login') }]);
      }
    } catch (error) { Alert.alert(google ? 'Google sign-in' : 'Create account', error.message || 'Please try again.'); }
    finally { setLoading(false); setGoogleLoading(false); inFlight.current = false; }
  };
  return <Page title="Make yourself at home." subtitle="Meet the people who make your neighborhood yours." eyebrow="JOIN LOCALITE">
    <Card>
      <Field label="Your name" value={username} onChangeText={setUsername} placeholder="What should we call you?" autoCapitalize="words"
        autoComplete="name" textContentType="name" maxLength={80} editable={!busy} />
      <Field label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none"
        autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" editable={!busy} />
      <Field label="Password" value={password} onChangeText={setPassword} placeholder="Choose a password" secureTextEntry={!showPassword}
        autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" editable={!busy}
        accessory={<IconButton icon={showPassword ? 'eye-off-outline' : 'eye-outline'} label={showPassword ? 'Hide password' : 'Show password'}
          onPress={() => setShowPassword(value => !value)} />} />
      <View style={[ui.row, { alignItems: 'center', marginBottom: 4 }]}>
        <Switch accessibilityLabel="Agree to the Terms of Service and Privacy Policy" value={agreeTerms} onValueChange={setAgreeTerms}
          disabled={busy} trackColor={{ true: palette.green }} />
        <Text style={[ui.caption, { flex: 1 }]}>
          I agree to the{' '}
          <Text style={ui.link} onPress={() => navigation.navigate('TermsOfService')}>Terms of Service</Text>
          {' '}and{' '}
          <Text style={ui.link} onPress={() => navigation.navigate('PrivacyPolicy')}>Privacy Policy</Text>.
        </Text>
      </View>
      <Action title="Create account" busy={loading} disabled={googleLoading} onPress={() => perform(false)} icon="arrow-forward" />
    </Card>
    <View style={{ alignItems: 'center', paddingVertical: 12 }}><Text style={ui.caption}>or continue with</Text></View>
    <GoogleSignInButton onPress={() => perform(true)} busy={googleLoading} disabled={loading} />
    <View style={{ marginTop: 28, alignItems: 'center', gap: 4 }}>
      <Text style={ui.muted}>Already part of the circle?</Text>
      <Touch disabled={busy} onPress={() => navigation.navigate('Login')} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={ui.link}>Sign in</Text>
      </Touch>
    </View>
  </Page>;
}
