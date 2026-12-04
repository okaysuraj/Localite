import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import HomeScreen from '../screens/shared/HomeScreen';
import SearchExploreScreen from '../screens/shared/SearchExploreScreen';
import CreateEventScreen from '../screens/events/CreateEventScreen';
import PeopleDiscoveryScreen from '../screens/network/PeopleDiscoveryScreen';
import { Touch, useReducedMotion } from '../components/ui/Touch';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();
const icons = {
  Hubs: ['compass-outline', 'compass'], Events: ['calendar-outline', 'calendar'],
  Organize: ['add-circle-outline', 'add-circle'], Social: ['people-outline', 'people'],
};

function TabButton({ href, pressOpacity, hoverEffect, android_ripple, ...props }) {
  return <Touch {...props} scale={0.95} />;
}

export default function MainTabs() {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  return <Tab.Navigator screenOptions={({ route }) => ({
    headerShown: false,
    tabBarIcon: ({ focused, color }) => <View style={[styles.icon, focused && styles.activeIcon]}>
      <Ionicons accessible={false} name={icons[route.name][focused ? 1 : 0]} size={23} color={color} />
    </View>,
    tabBarLabel: ({ focused, color, children }) => <Text style={[styles.label, { color, fontWeight: focused ? '600' : '500' }]}>{children}</Text>,
    tabBarButton: TabButton,
    tabBarActiveTintColor: colors.accent,
    tabBarInactiveTintColor: colors.fgMuted,
    tabBarHideOnKeyboard: true,
    tabBarVisibilityAnimationConfig: { show: { animation: 'timing', config: { duration: reducedMotion ? 0 : 180 } }, hide: { animation: 'timing', config: { duration: reducedMotion ? 0 : 140 } } },
    tabBarStyle: {
      backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border,
      paddingBottom: Math.max(8, insets.bottom), paddingTop: 6, height: 66 + Math.max(8, insets.bottom),
      elevation: 0, shadowOpacity: 0,
    },
    tabBarItemStyle: { minHeight: 54 },
    sceneStyle: { backgroundColor: colors.bg },
  })}>
    <Tab.Screen name="Hubs" component={HomeScreen} options={{ title: 'Nearby' }} />
    <Tab.Screen name="Events" component={SearchExploreScreen} options={{ title: 'Explore' }} />
    <Tab.Screen name="Organize" component={CreateEventScreen} options={{ title: 'Organize' }} />
    <Tab.Screen name="Social" component={PeopleDiscoveryScreen} options={{ title: 'People' }} />
  </Tab.Navigator>;
}
const styles = StyleSheet.create({
  icon: { alignItems: 'center', justifyContent: 'center', width: 55, height: 32, borderRadius: 16 },
  activeIcon: { backgroundColor: colors.accentSubtle },
  label: { fontSize: 11, lineHeight: 15, marginTop: 3 },
});
