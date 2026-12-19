import { request } from '../api/apiClient';

// Exact 1:1 API surface with localite-mobile/src/services/api.js.
export const getEvents = (params = {}) => request('/events', { params });
export const getCategories = () => request('/categories');
export const getRecommendedEvents = () => request('/events/recommended');
export const getEventById = (id) => request(`/events/${id}`);
export const createEvent = (data) => request('/events', { method: 'POST', data });
export const updateEvent = (id, data) => request(`/events/${id}`, { method: 'PUT', data });
export const deleteEvent = (id) => request(`/events/${id}`, { method: 'DELETE' });
export const rsvpToEvent = (id) => request(`/events/${id}/rsvp`, { method: 'POST' });
export const cancelRsvp = (id) => request(`/events/${id}/rsvp`, { method: 'DELETE' });
export const getEventRsvps = (id) => request(`/events/${id}/rsvps`);
export const getTicket = (id) => request(`/events/${id}/ticket`);
export const getMyEvents = (kind = 'hosted') => request('/events/my-events', { params: { kind } });
export const manageWaitlist = (eventId, userId, action) =>
  request(`/events/${eventId}/rsvp/${userId}/${action}`, { method: 'POST' });
export const checkInAttendee = (eventId, ticketId) =>
  request(`/events/${eventId}/checkin/${encodeURIComponent(ticketId)}`, { method: 'POST' });
export const inviteToEvent = (eventId, userId) =>
  request(`/events/${eventId}/invite/${userId}`, { method: 'POST' });

export const getEventMessages = (id, before) =>
  request(`/events/${id}/messages`, { params: { before } });
export const sendEventMessage = (id, content) =>
  request(`/events/${id}/messages`, {
    method: 'POST',
    data: typeof content === 'string' ? { content } : content,
  });

export const getConversations = () => request('/messages/direct/conversations');
export const getDirectMessages = (id, before) =>
  request(`/messages/direct/${id}`, { params: { before } });
export const sendDirectMessage = (id, data) =>
  request(`/messages/direct/${id}`, { method: 'POST', data });

export const getConnections = () => request('/users/connections');
export const getPendingConnections = () => request('/users/connections/pending');
export const acceptConnection = (id) =>
  request(`/users/connections/${id}/accept`, { method: 'PUT' });
export const declineConnection = (id) =>
  request(`/users/connections/${id}/decline`, { method: 'DELETE' });

export const getCurrentUser = () => request('/users/me');
export const getUsers = (q) => request('/users', { params: { q } });
export const getUser = (id) => request(`/users/${id}`);
export const updateProfile = (data) => request('/users/me', { method: 'PUT', data });
export const blockUser = (id) => request(`/users/${id}/block`, { method: 'POST' });
export const unblockUser = (id) => request(`/users/${id}/unblock`, { method: 'DELETE' });
export const getBlockedUsers = () => request('/users/blocked');
export const deleteAccount = () => request('/users/me', { method: 'DELETE' });
export const sendConnectionRequest = (id) =>
  request(`/users/${id}/connect`, { method: 'POST' });

export const getFollowingState = (id) => request(`/users/${id}/is-following`);
export const followUser = (id) => request(`/users/${id}/follow`, { method: 'POST' });
export const unfollowUser = (id) => request(`/users/${id}/unfollow`, { method: 'DELETE' });
export const getFollowers = (id, following = false) =>
  request(`/users/${id}/${following ? 'following' : 'followers'}`);

export const getFeed = () => request('/feed');
export const getReviews = (id) => request(`/users/${id}/reviews`);
export const submitReview = (id, data) =>
  request(`/events/${id}/reviews`, { method: 'POST', data });
export const getEventMedia = (id) => request(`/events/${id}/media`);

export const getLeaderboard = (sport) =>
  request('/leaderboard' + (sport ? `/${encodeURIComponent(sport)}` : ''));
export const submitMatchResult = (data) =>
  request('/leaderboard/submit-result', { method: 'POST', data });
export const getMatchHistory = (id) => request(`/matches/history/${id}`);
export const assignTeam = (eventId, userId, team) =>
  request(`/matches/events/${eventId}/teams`, {
    method: 'POST',
    data: { userId: String(userId), team },
  });
export const getSuggestedPartners = () => request('/matches/users');

export const getNotifications = () => request('/notifications');
export const markNotificationAsRead = (id) =>
  request(`/notifications/${id}/read`, { method: 'PUT' });

export const submitReport = (data) => request('/reports', { method: 'POST', data });
export const getReports = () => request('/reports');

export const triggerPanic = (lat, lng) =>
  request('/safety/panic', { method: 'POST', data: { lat, lng } });
export const getSafetyAlerts = () => request('/safety/alerts');
export const getSafetyContacts = () => request('/safety/contacts');
export const addSafetyContact = (id) =>
  request(`/safety/contacts/${id}`, { method: 'POST' });
export const removeSafetyContact = (id) =>
  request(`/safety/contacts/${id}`, { method: 'DELETE' });

export const getUserAnalytics = () => request('/users/me/analytics');
export const getAdminAnalytics = () => request('/admin/analytics');
export const getAdminReports = () => request('/admin/reports');
export const banUser = (id) => request(`/admin/users/${id}/ban`, { method: 'POST' });

export const getLiveLocations = (id) => request(`/events/${id}/locations`);
export const updateLiveLocation = (id, data) =>
  request(`/events/${id}/location`, { method: 'POST', data });
export const stopLiveLocation = (id) =>
  request(`/events/${id}/location`, { method: 'DELETE' });
