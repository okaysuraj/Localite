import { useEffect } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../../context/AuthContext';
import { useAction, useResource } from '../../hooks/useResource';
import { getCurrentUser } from '../../services/api';
import { Action, Page, PersonAvatar, ui } from '../../components/ui/Screen';
import { GroupedList, SettingRow } from '../../components/ui/GroupedList';
import { Touch } from '../../components/ui/Touch';
import { colors, typography } from '../../theme';

const sections = [
  { title: 'Your community', rows: [
    ['Messages', 'MessagesInbox', 'chatbubble-ellipses-outline'],
    ['My events', 'MyEvents', 'calendar-outline'],
    ['Organizer dashboard', 'OrganizerDashboard', 'grid-outline'],
  ] },
  { title: 'Activity', rows: [
    ['Your reviews', 'ReputationReviews', 'star-outline'],
    ['Sports leaderboard', 'Leaderboard', 'podium-outline'],
    ['Match history', 'MatchHistory', 'trophy-outline'],
  ] },
  { title: 'Preferences & account', rows: [
    ['Notifications', 'NotificationSettings', 'notifications-outline'],
    ['Privacy & blocked members', 'PrivacySettings', 'hand-left-outline'],
    ['Account', 'AccountSettings', 'person-circle-outline'],
  ] },
  { title: 'Support & safety', rows: [
    ['Safety center', 'SafetyCenter', 'shield-checkmark-outline'],
    ['Verification', 'VerificationCenter', 'checkmark-circle-outline'],
    ['Terms of service', 'TermsOfService', 'document-text-outline'],
    ['Privacy policy', 'PrivacyPolicy', 'lock-closed-outline'],
  ] },
];

export default function SettingsHomeScreen({ navigation }) {
  const { user, logout, cacheProfile } = useAuth();
  const profile = useResource(getCurrentUser, [user?.id]);
  const action = useAction();
  useEffect(() => {
    if (profile.data && profile.data.firebaseUid === user?.uid) void cacheProfile(profile.data).catch(() => {});
  }, [profile.data, user?.uid, cacheProfile]);
  const current = profile.data || user;
  const badges = Array.isArray(current?.badges) ? current.badges.filter(badge => typeof badge === 'string') : [];
  const signOut = () => Alert.alert('Sign out?', 'You can sign in again at any time.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign out', style: 'destructive', onPress: () => action.run(logout) },
  ]);
  return <Page title="Your profile" subtitle="A little about you. Everything in one place." refresh={profile.reload} loading={profile.loading}>
    {profile.error ? <Text accessibilityRole="alert" style={[ui.error, { marginBottom: 16 }]}>{profile.error} Your saved profile is shown below.</Text> : null}
    <View style={styles.identity}>
      <Touch onPress={() => navigation.navigate('EditProfile')} accessibilityLabel="Edit your profile photo" style={styles.avatar}>
        <PersonAvatar user={current} size={88} />
        <View style={styles.editBadge}><Ionicons accessible={false} name="camera" size={15} color="#fff" /></View>
      </Touch>
      <Text accessibilityRole="header" style={styles.name}>{typeof current?.username === 'string' ? current.username : 'Your profile'}</Text>
      <Text selectable style={[ui.muted, { textAlign: 'center' }]}>{typeof current?.email === 'string' ? current.email : ''}</Text>
      <Action secondary title="Edit profile" icon="create-outline" onPress={() => navigation.navigate('EditProfile')} style={{ paddingHorizontal: 24 }} />
    </View>
    <View style={styles.stats}>
      {[
        ['Hosted', current?.eventsHosted], ['Attended', current?.eventsAttended], ['XP', current?.xp],
      ].map(([label, value], index) => <View key={label} style={[styles.stat, index > 0 && styles.statDivider]}>
        <Text style={styles.statValue}>{Number.isFinite(Number(value)) ? Number(value) : 0}</Text>
        <Text style={ui.caption}>{label}</Text>
      </View>)}
    </View>
    {badges.length > 0 ? <View style={styles.badges}>{badges.map(badge => <View key={badge} style={styles.badge}>
      <Ionicons accessible={false} name="ribbon-outline" color={colors.accent} size={15} /><Text style={ui.link}>{badge}</Text>
    </View>)}</View> : null}
    {sections.map((section, index) => <GroupedList key={section.title} title={section.title}>
      {section.rows.map(([title, screen, icon], rowIndex) => <SettingRow key={screen} title={title} icon={icon}
        color={index === 2 ? colors.blue : colors.accent} tint={index === 2 ? colors.blueSubtle : colors.accentSubtle}
        last={rowIndex === section.rows.length - 1} onPress={() => navigation.navigate(screen)} />)}
    </GroupedList>)}
    {current?.admin === true ? <GroupedList><SettingRow title="Admin dashboard" icon="key-outline" last onPress={() => navigation.navigate('AdminDashboard')} /></GroupedList> : null}
    <Action secondary danger title="Sign out" icon="log-out-outline" busy={action.busy} onPress={signOut} />
    <Text style={styles.footer}>Localite · A little closer to your community.</Text>
  </Page>;
}
const styles = StyleSheet.create({
  identity: { alignItems: 'center', gap: 10, paddingTop: 4, paddingBottom: 20 },
  avatar: { marginBottom: 5 },
  editBadge: { position: 'absolute', bottom: 0, right: -2, width: 30, height: 30, backgroundColor: colors.accent, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.bg },
  name: { fontFamily: typography.fontFamily, fontSize: 25, lineHeight: 31, fontWeight: '700', letterSpacing: -0.6, color: colors.fg, textAlign: 'center' },
  stats: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 22, paddingVertical: 20, marginBottom: 30 },
  stat: { flex: 1, alignItems: 'center', gap: 5 },
  statDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border },
  statValue: { fontSize: 25, fontWeight: '600', color: colors.fg, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  badge: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: colors.accentSubtle, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  footer: { fontSize: 12, color: colors.fgMuted, textAlign: 'center', marginTop: 22, lineHeight: 19 },
});
