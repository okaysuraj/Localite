import { formatDate } from '../../utils/format';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Image as ImageIcon, MapPin, PaperPlaneTilt } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { useWebSocket } from '../../context/WebSocketContext';
import {
  getDirectMessages,
  getEventById,
  getEventMessages,
  getUser,
  sendDirectMessage,
  sendEventMessage,
} from '../../services/api';
import { uploadMedia } from '../../services/media';
import { useAction } from '../../hooks/useResource';
import { AuthMedia } from '../../components/AuthMedia';
import { VoicePlayer, VoiceRecorderButton } from '../../components/AudioTools';
import { Badge, Button, ErrorBanner, LoadingState } from '../../components/UI';

export default function ConversationPage({ mode }) {
  const { id } = useParams();
  const targetId = Number(id);
  const isGroup = mode === 'group';
  const { user } = useAuth();
  const ws = useWebSocket();
  const action = useAction();
  const [title, setTitle] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setLoading(true);
        setError('');
        return Promise.all([
          isGroup ? getEventById(targetId) : getUser(targetId),
          isGroup ? getEventMessages(targetId) : getDirectMessages(targetId),
        ]);
      })
      .then((result) => {
        if (!active || !result) return;
        const [meta, history] = result;
        setTitle(isGroup ? meta.title : meta.username);
        const list = Array.isArray(history) ? history : [];
        setMessages(list);
        setHasMore(list.length === 50);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load conversation.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isGroup, targetId]);

  useEffect(() => {
    if (!ws?.stompClient || !ws.isConnected || !targetId) return;
    const topic = isGroup ? `/topic/events/${targetId}` : '/user/queue/messages';
    const sub = ws.stompClient.subscribe(topic, (frame) => {
      try {
        const msg = JSON.parse(frame.body);
        if (!isGroup) {
          const senderId = msg.sender?.id ?? msg.senderId;
          const receiverId = msg.receiver?.id ?? msg.receiverId;
          const relevant =
            (senderId === targetId && receiverId === user?.id) ||
            (senderId === user?.id && receiverId === targetId);
          if (!relevant) return;
        }
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      } catch {
        // Ignore malformed frame
      }
    });
    return () => {
      try {
        sub.unsubscribe();
      } catch {
        // Already closed
      }
    };
  }, [ws?.stompClient, ws?.isConnected, isGroup, targetId, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const loadOlder = async () => {
    const oldest = messages[0]?.id;
    if (!oldest) return;
    const res = await action.run(() =>
      isGroup ? getEventMessages(targetId, oldest) : getDirectMessages(targetId, oldest),
    );
    if (res.ok && Array.isArray(res.value)) {
      setMessages((prev) => {
        const existing = new Set(prev.map((m) => m.id));
        return [...res.value.filter((m) => !existing.has(m.id)), ...prev];
      });
      setHasMore(res.value.length === 50);
    }
  };

  const sendPayload = async (payload) => {
    const res = await action.run(() =>
      isGroup ? sendEventMessage(targetId, payload) : sendDirectMessage(targetId, payload),
    );
    if (res.ok && res.value?.id) {
      setMessages((prev) => (prev.some((m) => m.id === res.value.id) ? prev : [...prev, res.value]));
      return true;
    }
    return false;
  };

  const handleSendText = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const ok = await sendPayload({ content: text, messageType: 'TEXT' });
    if (ok) setDraft('');
  };

  const handleImage = async (file) => {
    if (!file) return;
    const uploaded = await action.run(() =>
      uploadMedia(file, {
        purpose: 'chat',
        eventId: isGroup ? targetId : undefined,
        recipientId: isGroup ? undefined : targetId,
      }),
    );
    if (uploaded.ok && uploaded.value?.url) {
      await sendPayload({
        content: 'Shared a photo',
        messageType: 'IMAGE',
        metadata: uploaded.value.url,
      });
    }
  };

  const handleVoice = async (file) => {
    const uploaded = await action.run(() =>
      uploadMedia(file, {
        purpose: 'voice',
        eventId: isGroup ? targetId : undefined,
        recipientId: isGroup ? undefined : targetId,
      }),
    );
    if (uploaded.ok && uploaded.value?.url) {
      await sendPayload({
        content: 'Sent a voice note',
        messageType: 'VOICE',
        metadata: uploaded.value.url,
      });
    }
  };

  const handleLocation = async () => {
    if (!navigator.geolocation) {
      action.setError('Geolocation is not supported in this browser.');
      return;
    }
    await action.run(
      () =>
        new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              const coords = `${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}`;
              await sendPayload({
                content: 'Shared a location pin',
                messageType: 'LOCATION',
                metadata: coords,
              });
              resolve();
            },
            () => reject(new Error('Allow location access to share a pin.')),
          );
        }),
    );
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-3xl flex-col px-4 py-4 sm:px-6">
      <div className="mb-3 flex items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3">
        <div className="min-w-0">
          <Link
            to={isGroup ? `/events/${targetId}` : `/profile/${targetId}`}
            className="truncate text-base font-semibold text-fg hover:text-accent"
          >
            {title || (isGroup ? 'Event chat' : 'Direct message')}
          </Link>
          <p className="text-xs text-fg-muted">
            {isGroup ? 'Event group chat' : 'Direct message'}
          </p>
        </div>
        <Badge tone={ws?.isConnected ? 'accent' : 'neutral'}>
          {ws?.isConnected ? 'Live' : 'Connecting'}
        </Badge>
      </div>

      {(error || action.error) && (
        <div className="mb-3">
          <ErrorBanner message={error || action.error} />
        </div>
      )}

      <div className="flex-1 overflow-y-auto rounded-card border border-border bg-surface p-4 space-y-3">
        {loading ? (
          <LoadingState label="Loading messages..." />
        ) : (
          <>
            {hasMore && (
              <div className="flex justify-center">
                <Button variant="secondary" size="sm" busy={action.busy} onClick={loadOlder}>
                  Load earlier messages
                </Button>
              </div>
            )}
            {messages.length === 0 && (
              <p className="py-12 text-center text-sm text-fg-muted">
                No messages yet. Start the conversation below.
              </p>
            )}
            {messages.map((msg) => {
              const senderId = msg.senderId ?? msg.sender?.id;
              const senderName = typeof msg.sender === 'string' ? msg.sender : msg.sender?.username;
              const isMe = !!user?.id && senderId === user.id;
              const type = msg.messageType || 'TEXT';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  {isGroup && !isMe && senderName && (
                    <span className="mb-1 px-1 text-[11px] font-medium text-fg-muted">
                      {senderName}
                    </span>
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                      isMe
                        ? 'bg-accent text-white'
                        : 'bg-bg-subtle text-fg'
                    }`}
                  >
                    {type === 'IMAGE' && msg.metadata ? (
                      <AuthMedia
                        src={msg.metadata}
                        alt="Chat attachment"
                        className="max-h-72 rounded-xl object-cover"
                      />
                    ) : type === 'VOICE' && msg.metadata ? (
                      <VoicePlayer src={msg.metadata} />
                    ) : type === 'LOCATION' && msg.metadata ? (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(msg.metadata)}`}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex items-center gap-1.5 font-medium underline ${
                          isMe ? 'text-white' : 'text-accent'
                        }`}
                      >
                        <MapPin size={16} /> View shared pin ({msg.metadata})
                      </a>
                    ) : (
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    )}
                  </div>
                  {msg.sentAt && (
                    <span className="mt-1 px-1 text-[10px] text-fg-faint">
                      {formatDate(msg.sentAt)}
                    </span>
                  )}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      <form onSubmit={handleSendText} className="mt-3 flex items-center gap-2">
        <label
          title="Send photo"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-fg-muted hover:border-accent/40 hover:text-accent"
        >
          <ImageIcon size={18} />
          <input
            type="file"
            accept="image/*"
            disabled={action.busy}
            className="hidden"
            onChange={(e) => {
              void handleImage(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        <VoiceRecorderButton
          disabled={action.busy}
          onRecorded={(file) => void handleVoice(file)}
          onError={(msg) => action.setError(msg)}
        />
        <button
          type="button"
          title="Share location"
          aria-label="Share location"
          disabled={action.busy}
          onClick={handleLocation}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-fg-muted hover:border-accent/40 hover:text-accent disabled:opacity-50"
        >
          <MapPin size={18} />
        </button>
        <input
          type="text"
          placeholder="Write a message..."
          maxLength={4000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={action.busy}
          className="flex-1 rounded-full border border-border bg-surface px-4 py-2.5 text-sm text-fg placeholder:text-fg-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
        />
        <Button
          type="submit"
          busy={action.busy}
          disabled={!draft.trim()}
          className="h-10 w-10 rounded-full !p-0"
          aria-label="Send message"
        >
          <PaperPlaneTilt size={18} weight="fill" />
        </Button>
      </form>
    </div>
  );
}
