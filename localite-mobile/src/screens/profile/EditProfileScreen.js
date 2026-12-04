import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { getCurrentUser, updateProfile } from '../../services/api';
import { selectAndUpload } from '../../services/media';
import { useAction } from '../../hooks/useResource';
import { Action, Card, Field, Page, PersonAvatar, SectionHeader, ui } from '../../components/ui/Screen';
import { Touch } from '../../components/ui/Touch';

const sections = [
  ['The basics', [['username', 'Name'], ['neighborhood', 'Neighborhood'], ['bio', 'About you']]],
  ['Your interests', [['sportsInterests', 'Sports & activities'], ['interests', 'Other interests']]],
  ['Contact & social', [['phoneNumber', 'Phone number'], ['instagramHandle', 'Instagram handle'], ['twitterHandle', 'X handle'], ['linkedinHandle', 'LinkedIn profile']]],
];
export default function EditProfileScreen({ navigation }) {
  const { user, cacheProfile } = useAuth();
  const [form, setForm] = useState({});
  const action = useAction();
  useEffect(() => { setForm({ username: user?.username || '', bio: user?.bio || '', neighborhood: user?.neighborhood || '',
    sportsInterests: user?.sportsInterests || '', interests: user?.interests || '', phoneNumber: user?.phoneNumber || '',
    instagramHandle: user?.instagramHandle || '', twitterHandle: user?.twitterHandle || '', linkedinHandle: user?.linkedinHandle || '' }); }, [user?.id]);
  const change = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const save = async () => {
    const result = await action.run(async () => {
      const updated = await updateProfile(Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()])));
      await cacheProfile(updated);
    });
    if (result.ok) { Alert.alert('Profile saved', 'Your details are up to date.'); navigation.goBack(); }
  };
  const photo = () => action.run(async () => {
    const uploaded = await selectAndUpload({ purpose: 'profile' });
    if (uploaded) await cacheProfile(await getCurrentUser());
  });
  return <Page title="Make it yours." subtitle="A few details make it easier to find your people.">
    <View style={{ alignItems: 'center', marginBottom: 8, gap: 14 }}>
      <Touch accessibilityLabel="Change profile photo" disabled={action.busy} onPress={photo}><PersonAvatar user={user} size={104} /></Touch>
      <Action secondary title="Change photo" icon="camera-outline" busy={action.busy} onPress={photo} />
    </View>
    {sections.map(([title, fields]) => <View key={title}>
      <SectionHeader title={title} />
      <Card style={{ paddingBottom: 2 }}>
        {fields.map(([key, label]) => <Field key={key} label={label} value={form[key] || ''} onChangeText={value => change(key, value)}
          editable={!action.busy} maxLength={key === 'username' ? 80 : 255} multiline={key === 'bio'}
          hint={key === 'phoneNumber' ? 'Private. Adding your number does not verify it.' : undefined}
          autoCapitalize={key.includes('Handle') || key === 'linkedinHandle' ? 'none' : 'sentences'}
          autoComplete={key === 'phoneNumber' ? 'tel' : key === 'username' ? 'name' : 'off'}
          keyboardType={key === 'phoneNumber' ? 'phone-pad' : 'default'} />)}
      </Card>
    </View>)}
    <Text style={[ui.caption, { marginVertical: 10 }]}>You control who sees your details in Privacy settings.</Text>
    <Action title="Save profile" icon="checkmark" busy={action.busy} onPress={save} />
  </Page>;
}
