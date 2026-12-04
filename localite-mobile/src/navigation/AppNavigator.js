import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DefaultTheme, NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { useReducedMotion } from '../components/ui/Touch';
import { colors } from '../theme';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import MainTabs from './MainTabs';
import WelcomeCarouselScreen from '../screens/auth/WelcomeCarouselScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import EmailVerificationScreen from '../screens/auth/EmailVerificationScreen';
import HomeScreen from '../screens/shared/HomeScreen';
import SearchExploreScreen from '../screens/shared/SearchExploreScreen';
import CreateEventScreen from '../screens/events/CreateEventScreen';
import EventDetailScreen from '../screens/events/EventDetailScreen';
import MyEventsScreen from '../screens/events/MyEventsScreen';
import ConversationScreen from '../screens/chat/ConversationScreen';
import MessagesInboxScreen from '../screens/chat/MessagesInboxScreen';
import NewConversationScreen from '../screens/chat/NewConversationScreen';
import SettingsHomeScreen from '../screens/settings/SettingsHomeScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import AccountSettingsScreen from '../screens/profile/AccountSettingsScreen';
import PreferencesScreen from '../screens/settings/PreferencesScreen';
import PublicProfileScreen from '../screens/profile/PublicProfileScreen';
import FollowersScreen from '../screens/profile/FollowersScreen';
import ReportScreen from '../screens/profile/ReportScreen';
import ReputationReviewsScreen from '../screens/network/ReputationReviewsScreen';
import WriteReviewScreen from '../screens/events/WriteReviewScreen';
import AttendeesScreen from '../screens/events/AttendeesScreen';
import TicketQRCodeScreen from '../screens/matches/TicketQRCodeScreen';
import ScannerScreen from '../screens/shared/ScannerScreen';
import MediaViewerScreen from '../screens/shared/MediaViewerScreen';
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import OrganizerDashboardScreen from '../screens/dashboard/OrganizerDashboardScreen';
import AdminDashboardScreen from '../screens/dashboard/AdminDashboardScreen';
import LeaderboardScreen from '../screens/network/LeaderboardScreen';
import MatchHistoryScreen from '../screens/matches/MatchHistoryScreen';
import TeamFormationScreen from '../screens/matches/TeamFormationScreen';
import SuggestedPeopleScreen from '../screens/shared/SuggestedPeopleScreen';
import SafetyCenterScreen from '../screens/settings/SafetyCenterScreen';
import VerificationCenterScreen from '../screens/settings/VerificationCenterScreen';
import LiveMapTrackingScreen from '../screens/matches/LiveMapTrackingScreen';
import LogoutDeleteAccountScreen from '../screens/shared/LogoutDeleteAccountScreen';

const Stack = createNativeStackNavigator();
const navigation = createNavigationContainerRef();
const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: colors.accent, background: colors.bg, card: colors.surface, text: colors.fg, border: colors.border } };
const screens = {
  MainApp: MainTabs,
  EventDetail: EventDetailScreen, CreateEvent: CreateEventScreen, MyEvents: MyEventsScreen,
  EventsList: SearchExploreScreen, Discover: SearchExploreScreen,
  EventGroupChat: ConversationScreen, Chat: ConversationScreen, DirectMessage: ConversationScreen, ChatScreen1x1: ConversationScreen,
  MessagesInbox: MessagesInboxScreen, NewConversation: NewConversationScreen, MessageRequestsScreen: MessagesInboxScreen,
  SettingsHome: SettingsHomeScreen, EditProfile: EditProfileScreen, AccountSettings: AccountSettingsScreen,
  NotificationSettings: PreferencesScreen, PrivacySettings: PreferencesScreen,
  PublicProfile: PublicProfileScreen, Followers: FollowersScreen, ReportUser: ReportScreen, ReportEvent: ReportScreen,
  ReputationReviews: ReputationReviewsScreen, WriteReview: WriteReviewScreen,
  EventParticipants: AttendeesScreen, AttendeeManagement: AttendeesScreen,
  TicketQRCode: TicketQRCodeScreen, EntryPass: TicketQRCodeScreen, Scanner: ScannerScreen,
  MediaViewer: MediaViewerScreen, Notifications: NotificationsScreen,
  OrganizerDashboard: OrganizerDashboardScreen, Analytics: OrganizerDashboardScreen, RevenueDashboard: OrganizerDashboardScreen,
  AdminDashboard: AdminDashboardScreen, Leaderboard: LeaderboardScreen, MatchHistory: MatchHistoryScreen,
  TeamFormation: TeamFormationScreen, FindPlayers: SuggestedPeopleScreen,
  SafetyCenter: SafetyCenterScreen, EmergencySOS: SafetyCenterScreen,
  VerificationCenter: VerificationCenterScreen, LiveMapTracking: LiveMapTrackingScreen, LogoutDeleteAccount: LogoutDeleteAccountScreen,
  // Older entry points now open the same saved event form instead of disconnected wizards.
  CreateEventBasicInfo: CreateEventScreen, CreateEventDateTime: CreateEventScreen, CreateEventLocationPicker: CreateEventScreen,
  CreateEventCapacityRules: CreateEventScreen, CreateEventPaymentSetup: CreateEventScreen, CreateEventReviewPublish: CreateEventScreen,
};
export default function AppNavigator() {
  const reducedMotion = useReducedMotion();
  const { user, loading } = useAuth();
  const { target, clearTarget } = useNotifications();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ready || !user?.id || !target || !navigation.isReady()) return;
    const targetId = Number(target.targetId);
    if (target.route === 'DirectMessage' && Number.isSafeInteger(targetId) && targetId > 0) navigation.navigate('DirectMessage', { userId: targetId });
    else if (target.route === 'EventDetail' && Number.isSafeInteger(targetId) && targetId > 0) navigation.navigate('EventDetail', { eventId: targetId });
    else navigation.navigate(['SafetyCenter', 'MessagesInbox'].includes(target.route) ? target.route : 'Notifications');
    clearTarget();
  }, [target, ready, user?.id]);
  if (loading) return <View style={{ flex: 1, backgroundColor: '#f7f8f5', alignItems: 'center', justifyContent: 'center' }}><StatusBar style="dark" /><ActivityIndicator color="#1a6b4a" /></View>;
  return <NavigationContainer theme={theme} ref={navigation} onReady={() => setReady(true)}>
    <Stack.Navigator screenOptions={{ headerShown: false, statusBarStyle: 'dark', statusBarAnimation: 'fade', animation: reducedMotion ? 'fade' : 'default', gestureEnabled: true, contentStyle: { backgroundColor: colors.bg } }}>
      {user?.id ? Object.entries(screens).map(([name, component]) => <Stack.Screen key={name} name={name} component={component} />) : <>
        <Stack.Screen name="WelcomeCarousel" component={WelcomeCarouselScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="EmailVerification" component={EmailVerificationScreen} />
      </>}
    </Stack.Navigator>
  </NavigationContainer>;
}
