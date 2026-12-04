import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../../context/AuthContext';
import { useResource } from '../../hooks/useResource';
import { getEvents, getFeed, getRecommendedEvents } from '../../services/api';
import { Page, Empty, EventCard, IconButton, ResourceState, SectionHeader, ui, palette } from '../../components/ui/Screen';
import { Touch } from '../../components/ui/Touch';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const resource = useResource(async () => {
    const [recommended, events, feed] = await Promise.all([getRecommendedEvents(), getEvents({ limit: 10 }), getFeed()]);
    return { recommended, events, feed };
  }, [user?.id]);
  const openEvent = event => navigation.navigate('EventDetail', { eventId: event.id });
  const events = resource.data?.recommended.length ? resource.data.recommended : resource.data?.events || [];
  return <View style={{ flex: 1, backgroundColor: palette.bg }}>
    <Page title="Good things, nearby." eyebrow={user?.username ? 'HELLO, ' + user.username.toLocaleUpperCase() : 'WELCOME TO LOCALITE'}
      subtitle="Find your people. Make a little room for a good plan." refresh={resource.reload} loading={resource.loading}
      actions={<><IconButton icon="chatbubble-ellipses-outline" label="Messages" onPress={() => navigation.navigate('MessagesInbox')} />
        <IconButton icon="notifications-outline" label="Notifications" onPress={() => navigation.navigate('Notifications')} /></>}>
      <View style={styles.shortcuts}>
        {[['My plans', 'Your next get-together', 'calendar-outline', 'MyEvents'], ['Explore', 'Find something you love', 'compass-outline', 'Events']].map(([title, detail, icon, screen]) =>
          <Touch key={screen} onPress={() => navigation.navigate(screen)} style={styles.shortcut}>
            <View style={styles.shortcutIcon}><Ionicons accessible={false} name={icon} size={23} color={palette.green} /></View>
            <Text style={styles.shortcutTitle}>{title}</Text><Text style={ui.caption}>{detail}</Text>
          </Touch>)}
      </View>
      <ResourceState resource={resource}>
        <SectionHeader title="Picked for you" action="See all" onPress={() => navigation.navigate('Events')} />
        {events.map(event => <EventCard key={event.id} event={event} onPress={() => openEvent(event)} />)}
        {events.length === 0 ? <Empty title="Your next gathering starts here" detail="A walk, a game, a shared interest. Explore an event or bring people together."
          icon="calendar-outline" action="Explore gatherings" onPress={() => navigation.navigate('Events')} /> : null}
        <SectionHeader title="Your community" action="Find people" onPress={() => navigation.navigate('Social')} />
        {resource.data?.feed.length ? resource.data.feed.map(item => <View key={item.event.id}>
          <Text style={[ui.muted, { marginBottom: 10 }]}>{item.actor.username} is hosting</Text>
          <EventCard event={item.event} onPress={() => openEvent(item.event)} />
        </View>) : <Empty title="A little quiet here" detail="Follow local organizers to keep their next gathering close." icon="people-outline" />}
      </ResourceState>
      <View style={{ height: 78 }} />
    </Page>
    <Touch accessibilityLabel="Create an event" onPress={() => navigation.navigate('Organize')} style={styles.floating}>
      <Ionicons accessible={false} name="add" size={29} color="#fff" />
    </Touch>
  </View>;
}
const styles = StyleSheet.create({
  shortcuts: { flexDirection: 'row', gap: 12 },
  shortcut: { flex: 1, padding: 17, backgroundColor: '#fff', borderRadius: 22, gap: 7 },
  shortcutIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: palette.soft, justifyContent: 'center', alignItems: 'center', marginBottom: 5 },
  shortcutTitle: { color: palette.ink, fontSize: 17, fontWeight: '600', letterSpacing: -0.3 },
  floating: { position: 'absolute', right: 22, bottom: 22, width: 58, height: 58, borderRadius: 22, backgroundColor: palette.green,
    alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#133D2A', shadowOpacity: 0.16, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
});
