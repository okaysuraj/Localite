import { formatDate } from '../../utils/format';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChatCircleDots, Plus, UserPlus } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { useAction, useResource } from '../../hooks/useResource';
import {
  acceptConnection,
  declineConnection,
  getConversations,
  getPendingConnections,
} from '../../services/api';
import {
  Avatar,
  Button,
  Card,
  ErrorBanner,
  Page,
  ResourceState,
  SegmentedControl,
} from '../../components/UI';

export default function MessagesInboxPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const action = useAction();
  const [tab, setTab] = useState('chats');

  const resource = useResource(async () => {
    const [conversations, pending] = await Promise.all([
      getConversations(),
      getPendingConnections(),
    ]);
    return { conversations, pending };
  }, [user?.id]);

  const handleRequest = async (connectionId, accept) => {
    const res = await action.run(() =>
      accept ? acceptConnection(connectionId) : declineConnection(connectionId),
    );
    if (res.ok) await resource.reload();
  };

  const conversations = resource.data?.conversations || [];
  const pending = resource.data?.pending || [];

  return (
    <Page
      maxWidth="max-w-3xl"
      title="Messages"
      subtitle="Conversations and incoming connection requests."
      actions={
        <Button onClick={() => navigate('/messages/new')}>
          <Plus size={16} weight="bold" /> New message
        </Button>
      }
    >
      <SegmentedControl
        label="Messages view"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'chats', label: `Chats (${conversations.length})` },
          { value: 'requests', label: `Requests (${pending.length})` },
        ]}
      />
      {action.error && <ErrorBanner message={action.error} />}

      <ResourceState
        resource={resource}
        empty={
          tab === 'chats' && conversations.length === 0
            ? {
                icon: ChatCircleDots,
                title: 'No conversations yet',
                detail: 'Say hello to someone from People or start a new message.',
                actionLabel: 'New message',
                onAction: () => navigate('/messages/new'),
              }
            : tab === 'requests' && pending.length === 0
              ? {
                  icon: UserPlus,
                  title: 'No pending requests',
                  detail: 'Incoming connection requests will appear here.',
                }
              : null
        }
      >
        {tab === 'chats' ? (
          <div className="space-y-2.5">
            {conversations.map((msg) => {
              const peer = msg.sender?.id === user?.id ? msg.receiver : msg.sender;
              if (!peer?.id) return null;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => navigate(`/messages/${peer.id}`)}
                  className="flex w-full items-center gap-3.5 rounded-card border border-border bg-surface p-4 text-left transition hover:border-accent/40"
                >
                  <Avatar user={peer} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-fg">{peer.username}</p>
                      <span className="shrink-0 text-xs text-fg-faint">{formatDate(msg.sentAt)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-fg-muted">
                      {msg.messageType === 'IMAGE'
                        ? 'Photo'
                        : msg.messageType === 'VOICE'
                          ? 'Voice note'
                          : msg.messageType === 'LOCATION'
                            ? 'Location pin'
                            : msg.content}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {pending.map((req) => (
              <Card key={req.connectionId} className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/profile/${req.requesterId}`)}
                  className="text-left"
                >
                  <p className="text-sm font-semibold text-fg">{req.requesterName}</p>
                  <p className="text-xs text-fg-muted">Wants to connect with you</p>
                </button>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    busy={action.busy}
                    onClick={() => handleRequest(req.connectionId, true)}
                  >
                    Accept
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    busy={action.busy}
                    onClick={() => handleRequest(req.connectionId, false)}
                  >
                    Decline
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </ResourceState>
    </Page>
  );
}
