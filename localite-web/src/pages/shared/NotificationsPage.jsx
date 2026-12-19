import { formatDate } from '../../utils/format';
import { useNavigate } from 'react-router-dom';
import { Bell } from '@phosphor-icons/react';
import { useNotifications } from '../../context/NotificationContext';
import { useAction, useResource } from '../../hooks/useResource';
import { getNotifications, markNotificationAsRead } from '../../services/api';
import { Badge, Card, ErrorBanner, Page, ResourceState } from '../../components/UI';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { refreshUnread } = useNotifications();
  const action = useAction();
  const resource = useResource(getNotifications);

  const openNotification = async (item) => {
    if (!item.read && !item.isRead) {
      await action.run(() => markNotificationAsRead(item.id));
      await refreshUnread();
      resource.setData((prev) =>
        (prev || []).map((n) => (n.id === item.id ? { ...n, read: true, isRead: true } : n)),
      );
    }
    const targetId = Number(item.targetId);
    if (item.route === 'DirectMessage' && Number.isSafeInteger(targetId) && targetId > 0) {
      navigate(`/messages/${targetId}`);
    } else if (item.route === 'EventDetail' && Number.isSafeInteger(targetId) && targetId > 0) {
      navigate(`/events/${targetId}`);
    } else if (item.route === 'SafetyCenter') {
      navigate('/settings/safety');
    } else if (item.route === 'MessagesInbox') {
      navigate('/messages');
    }
  };

  const list = resource.data || [];

  return (
    <Page
      maxWidth="max-w-3xl"
      eyebrow="ACTIVITY"
      title="Notifications"
      subtitle="Updates about events, messages, connections, and safety alerts."
    >
      {action.error && <ErrorBanner message={action.error} />}
      <ResourceState
        resource={resource}
        empty={
          !resource.loading && list.length === 0
            ? {
                icon: Bell,
                title: 'You are all caught up',
                detail: 'New activity and invitations will appear here.',
              }
            : null
        }
      >
        <div className="space-y-2.5">
          {list.map((item) => {
            const unread = !item.read && !item.isRead;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openNotification(item)}
                className="w-full text-left"
              >
                <Card
                  className={`flex items-start justify-between gap-3 transition hover:border-accent/40 ${
                    unread ? 'border-accent/35 bg-accent-subtle/40' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-fg">{item.message}</p>
                    <p className="text-xs text-fg-faint">{formatDate(item.createdAt)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.type && (
                      <Badge tone={item.type === 'SAFETY' ? 'error' : 'neutral'}>{item.type}</Badge>
                    )}
                    {unread && <span className="h-2.5 w-2.5 rounded-full bg-accent" />}
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      </ResourceState>
    </Page>
  );
}
