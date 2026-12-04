import { Alert, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useResource, useAction } from '../../hooks/useResource';
import { getUser, getFollowingState, followUser, unfollowUser, blockUser, sendConnectionRequest } from '../../services/api';
import { Action, Card, Page, PersonAvatar, ResourceState, ui, palette } from '../../components/ui/Screen';
import { GroupedList, SettingRow } from '../../components/ui/GroupedList';

export default function PublicProfileScreen({ navigation, route }) {
  const userId = route.params?.userId;
  const { user } = useAuth();
  const action = useAction();
  const resource = useResource(async () => {
    if (!userId) throw new Error('Choose a member first.');
    const [profile, following] = await Promise.all([getUser(userId), getFollowingState(userId)]); return { profile, following };
  }, [userId]);
  const profile = resource.data?.profile;
  const own = user?.id === profile?.id;
  const toggle = async () => {
    const result = await action.run(() => resource.data.following ? unfollowUser(userId) : followUser(userId));
    if (result.ok) await resource.reload();
  };
  const block = () => Alert.alert('Block this member?', 'Messages and contact requests between you will be unavailable.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Block', style: 'destructive', onPress: async () => {
      if ((await action.run(() => blockUser(userId))).ok) navigation.goBack();
    } },
  ]);
  return <Page title="Member profile" refresh={resource.reload} loading={resource.loading}>
    <ResourceState resource={resource}>{profile ? <>
      <View style={styles.identity}><PersonAvatar user={profile} size={100} />
        <Text accessibilityRole="header" style={styles.name}>{profile.username}</Text>
        {profile.neighborhood ? <Text style={ui.muted}>{profile.neighborhood}</Text> : null}
      </View>
      <View style={styles.stats}>
        {[[profile.eventsHosted ?? 0, 'Hosted'], [profile.eventsAttended ?? 0, 'Attended'], [profile.reviewCount ?? 0, 'Reviews']].map(([value, label]) =>
          <View key={label} style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={ui.caption}>{label}</Text></View>)}
      </View>
      {profile.bio || profile.sportsInterests || profile.interests ? <Card>
        {profile.bio ? <Text style={[ui.muted, { color: palette.ink }]}>{profile.bio}</Text> : null}
        {profile.sportsInterests || profile.interests ? <Text style={ui.muted}>{[profile.sportsInterests, profile.interests].filter(Boolean).join(" · ")}</Text> : null}
      </Card> : null}
      {!own ? <View style={{ marginBottom: 22 }}>
        <Action title="Message" icon="chatbubble-outline" onPress={() => navigation.navigate('DirectMessage', { user: profile })} />
        <Action secondary title={resource.data.following ? 'Unfollow organizer' : 'Follow organizer'} icon={resource.data.following ? 'checkmark' : 'add'}
          busy={action.busy} onPress={toggle} />
        <Action secondary title="Connect" icon="person-add-outline" busy={action.busy} onPress={async () => {
          if ((await action.run(() => sendConnectionRequest(profile.id))).ok) Alert.alert('Request sent', 'They can accept your request in their inbox.');
        }} />
      </View> : <Action title="Edit your profile" icon="create-outline" onPress={() => navigation.navigate('EditProfile')} />}
      <GroupedList title="In the community">
        <SettingRow title="Followers" icon="people-outline" onPress={() => navigation.navigate('Followers', { userId })} />
        <SettingRow title="Following" icon="person-add-outline" onPress={() => navigation.navigate('Followers', { userId, following: true })} />
        <SettingRow title="Reviews" icon="star-outline" last
          detail={profile.reviewCount > 0 && typeof profile.averageRating === 'number' ? profile.averageRating.toFixed(1) + ' out of 5' : 'No reviews yet'}
          onPress={() => navigation.navigate('ReputationReviews', { userId })} />
      </GroupedList>
      {!own ? <GroupedList title="Your boundaries">
        <SettingRow title="Report member" icon="flag-outline" onPress={() => navigation.navigate('ReportUser', { userId })} />
        <SettingRow title="Block member" icon="hand-left-outline" danger last onPress={block} />
      </GroupedList> : null}
    </> : null}</ResourceState>
  </Page>;
}
const styles = StyleSheet.create({
  identity: { alignItems: 'center', paddingTop: 8, paddingBottom: 26, gap: 12 },
  name: { fontSize: 27, lineHeight: 34, fontWeight: '700', letterSpacing: -0.7, color: palette.ink, textAlign: 'center' },
  stats: { flexDirection: 'row', backgroundColor: '#fff', padding: 20, borderRadius: 22, marginBottom: 20 },
  stat: { flex: 1, alignItems: 'center', gap: 6 },
  statValue: { color: palette.ink, fontSize: 25, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
