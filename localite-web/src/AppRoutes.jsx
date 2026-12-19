import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { LoadingState } from './components/UI';

const WelcomePage = lazy(() => import('./pages/auth/WelcomePage'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const SignupPage = lazy(() => import('./pages/auth/SignupPage'));
const EmailVerificationPage = lazy(() => import('./pages/auth/EmailVerificationPage'));
const HomePage = lazy(() => import('./pages/main/HomePage'));
const ExplorePage = lazy(() => import('./pages/main/ExplorePage'));
const PeopleDiscoveryPage = lazy(() => import('./pages/main/PeopleDiscoveryPage'));
const SuggestedPeoplePage = lazy(() => import('./pages/main/SuggestedPeoplePage'));
const EventDetailPage = lazy(() => import('./pages/events/EventDetailPage'));
const CreateEventPage = lazy(() => import('./pages/events/CreateEventPage'));
const MyEventsPage = lazy(() => import('./pages/events/MyEventsPage'));
const AttendeesPage = lazy(() => import('./pages/events/AttendeesPage'));
const TicketQRCodePage = lazy(() => import('./pages/events/TicketQRCodePage'));
const ScannerPage = lazy(() => import('./pages/events/ScannerPage'));
const MediaViewerPage = lazy(() => import('./pages/events/MediaViewerPage'));
const LiveMapTrackingPage = lazy(() => import('./pages/events/LiveMapTrackingPage'));
const WriteReviewPage = lazy(() => import('./pages/events/WriteReviewPage'));
const MessagesInboxPage = lazy(() => import('./pages/chat/MessagesInboxPage'));
const NewConversationPage = lazy(() => import('./pages/chat/NewConversationPage'));
const ConversationPage = lazy(() => import('./pages/chat/ConversationPage'));
const PublicProfilePage = lazy(() => import('./pages/network/PublicProfilePage'));
const FollowersPage = lazy(() => import('./pages/network/FollowersPage'));
const ReputationReviewsPage = lazy(() => import('./pages/network/ReputationReviewsPage'));
const LeaderboardPage = lazy(() => import('./pages/network/LeaderboardPage'));
const MatchHistoryPage = lazy(() => import('./pages/network/MatchHistoryPage'));
const TeamFormationPage = lazy(() => import('./pages/network/TeamFormationPage'));
const OrganizerDashboardPage = lazy(() => import('./pages/dashboards/OrganizerDashboardPage'));
const AdminDashboardPage = lazy(() => import('./pages/dashboards/AdminDashboardPage'));
const SettingsHomePage = lazy(() => import('./pages/settings/SettingsHomePage'));
const EditProfilePage = lazy(() => import('./pages/settings/EditProfilePage'));
const AccountSettingsPage = lazy(() => import('./pages/settings/AccountSettingsPage'));
const PreferencesPage = lazy(() => import('./pages/settings/PreferencesPage'));
const SafetyCenterPage = lazy(() => import('./pages/settings/SafetyCenterPage'));
const VerificationCenterPage = lazy(() => import('./pages/settings/VerificationCenterPage'));
const ReportPage = lazy(() => import('./pages/settings/ReportPage'));
const DeleteAccountPage = lazy(() => import('./pages/settings/DeleteAccountPage'));
const NotificationsPage = lazy(() => import('./pages/shared/NotificationsPage'));
const LegalPage = lazy(() => import('./pages/shared/LegalPage'));
const NotFoundPage = lazy(() => import('./pages/shared/NotFoundPage'));

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Checking your session..." />;
  return user?.id ? children : <Navigate to="/login" replace />;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Loading..." />;
  return user?.id ? <Navigate to="/dashboard" replace /> : children;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingState label="Loading page..." />}>
      <Routes>
        <Route path="/" element={<PublicOnly><WelcomePage /></PublicOnly>} />
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
        <Route path="/signup" element={<PublicOnly><SignupPage /></PublicOnly>} />
        <Route path="/verify-email" element={<EmailVerificationPage />} />
        <Route path="/terms" element={<LegalPage mode="terms" />} />
        <Route path="/privacy" element={<LegalPage mode="privacy" />} />
        <Route path="/events" element={<ExplorePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/events/:id" element={<EventDetailPage />} />

        <Route path="/dashboard" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
        <Route path="/network" element={<ProtectedRoute><PeopleDiscoveryPage /></ProtectedRoute>} />
        <Route path="/matches/find-players" element={<ProtectedRoute><SuggestedPeoplePage /></ProtectedRoute>} />
        <Route path="/events/create" element={<ProtectedRoute><CreateEventPage /></ProtectedRoute>} />
        <Route path="/events/:id/edit" element={<ProtectedRoute><CreateEventPage /></ProtectedRoute>} />
        <Route path="/my-events" element={<ProtectedRoute><MyEventsPage /></ProtectedRoute>} />
        <Route path="/events/:id/participants" element={<ProtectedRoute><AttendeesPage /></ProtectedRoute>} />
        <Route path="/events/:eventId/ticket" element={<ProtectedRoute><TicketQRCodePage /></ProtectedRoute>} />
        <Route path="/events/:eventId/checkin" element={<ProtectedRoute><ScannerPage /></ProtectedRoute>} />
        <Route path="/events/:eventId/media" element={<ProtectedRoute><MediaViewerPage /></ProtectedRoute>} />
        <Route path="/events/:eventId/map" element={<ProtectedRoute><LiveMapTrackingPage /></ProtectedRoute>} />
        <Route path="/events/:id/review" element={<ProtectedRoute><WriteReviewPage /></ProtectedRoute>} />
        <Route path="/events/:id/chat" element={<ProtectedRoute><ConversationPage mode="group" /></ProtectedRoute>} />

        <Route path="/messages" element={<ProtectedRoute><MessagesInboxPage /></ProtectedRoute>} />
        <Route path="/messages/new" element={<ProtectedRoute><NewConversationPage /></ProtectedRoute>} />
        <Route path="/messages/:id" element={<ProtectedRoute><ConversationPage mode="direct" /></ProtectedRoute>} />

        <Route path="/profile/:id" element={<ProtectedRoute><PublicProfilePage /></ProtectedRoute>} />
        <Route path="/profile/:id/followers" element={<ProtectedRoute><FollowersPage following={false} /></ProtectedRoute>} />
        <Route path="/profile/:id/following" element={<ProtectedRoute><FollowersPage following /></ProtectedRoute>} />
        <Route path="/reputation-reviews" element={<ProtectedRoute><ReputationReviewsPage /></ProtectedRoute>} />
        <Route path="/users/:id/reviews" element={<ProtectedRoute><ReputationReviewsPage /></ProtectedRoute>} />
        <Route path="/leaderboard" element={<ProtectedRoute><LeaderboardPage /></ProtectedRoute>} />
        <Route path="/matches/history" element={<ProtectedRoute><MatchHistoryPage /></ProtectedRoute>} />
        <Route path="/matches/history/:userId" element={<ProtectedRoute><MatchHistoryPage /></ProtectedRoute>} />
        <Route path="/matches/:id/teams" element={<ProtectedRoute><TeamFormationPage /></ProtectedRoute>} />

        <Route path="/dashboard/host" element={<ProtectedRoute><OrganizerDashboardPage /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute><AdminDashboardPage /></ProtectedRoute>} />

        <Route path="/settings" element={<ProtectedRoute><SettingsHomePage /></ProtectedRoute>} />
        <Route path="/settings/profile" element={<ProtectedRoute><EditProfilePage /></ProtectedRoute>} />
        <Route path="/settings/account" element={<ProtectedRoute><AccountSettingsPage /></ProtectedRoute>} />
        <Route path="/settings/notifications" element={<ProtectedRoute><PreferencesPage mode="notifications" /></ProtectedRoute>} />
        <Route path="/settings/privacy" element={<ProtectedRoute><PreferencesPage mode="privacy" /></ProtectedRoute>} />
        <Route path="/settings/safety" element={<ProtectedRoute><SafetyCenterPage /></ProtectedRoute>} />
        <Route path="/settings/verification" element={<ProtectedRoute><VerificationCenterPage /></ProtectedRoute>} />
        <Route path="/settings/delete-account" element={<ProtectedRoute><DeleteAccountPage /></ProtectedRoute>} />
        <Route path="/report/user/:id" element={<ProtectedRoute><ReportPage targetType="USER" /></ProtectedRoute>} />
        <Route path="/report/event/:id" element={<ProtectedRoute><ReportPage targetType="EVENT" /></ProtectedRoute>} />

        <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
