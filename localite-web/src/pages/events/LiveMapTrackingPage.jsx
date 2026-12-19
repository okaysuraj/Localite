import { formatDate } from '../../utils/format';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MapPin, NavigationArrow } from '@phosphor-icons/react';
import { getEventById, getLiveLocations, stopLiveLocation, updateLiveLocation } from '../../services/api';
import { useWebSocket } from '../../context/WebSocketContext';
import { useAction, useResource } from '../../hooks/useResource';
import { Badge, Button, Card, ErrorBanner, Page, ResourceState } from '../../components/UI';

export default function LiveMapTrackingPage() {
  const { eventId: rawId, id } = useParams();
  const eventId = Number(rawId || id);
  const ws = useWebSocket();
  const action = useAction();
  const [sharing, setSharing] = useState(false);

  const resource = useResource(async () => {
    const [event, locations] = await Promise.all([getEventById(eventId), getLiveLocations(eventId)]);
    return { event, locations };
  }, [eventId]);

  const [liveOverrides, setLiveOverrides] = useState(null);
  const positions = liveOverrides ?? resource.data?.locations ?? [];

  useEffect(() => {
    if (!ws?.stompClient || !ws.isConnected || !eventId) return;
    const sub = ws.stompClient.subscribe(`/topic/event/${eventId}/location`, (frame) => {
      try {
        const msg = JSON.parse(frame.body);
        if (msg.stopped) {
          setLiveOverrides((prev) =>
            (prev ?? resource.data?.locations ?? []).filter((p) => p.userId !== msg.userId),
          );
        } else if (msg.userId) {
          setLiveOverrides((prev) => {
            const rest = (prev ?? resource.data?.locations ?? []).filter(
              (p) => p.userId !== msg.userId,
            );
            return [...rest, msg];
          });
        }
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
  }, [ws?.stompClient, ws?.isConnected, eventId, resource.data?.locations]);

  useEffect(() => {
    if (!sharing) return;
    let watchId;
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          void updateLiveLocation(eventId, {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          }).catch(() => {});
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 5000 },
      );
    }
    return () => {
      if (watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
      void stopLiveLocation(eventId).catch(() => {});
    };
  }, [sharing, eventId]);

  const toggleShare = async () => {
    if (sharing) {
      setSharing(false);
      await action.run(() => stopLiveLocation(eventId));
      return;
    }
    const res = await action.run(
      () =>
        new Promise((resolve, reject) => {
          if (!navigator.geolocation) {
            reject(new Error('Geolocation is not supported in this browser.'));
            return;
          }
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              await updateLiveLocation(eventId, {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
              });
              resolve();
            },
            () => reject(new Error('Allow location access to share your live position.')),
          );
        }),
    );
    if (res.ok) setSharing(true);
  };

  return (
    <Page
      maxWidth="max-w-3xl"
      eyebrow={resource.data?.event?.title || 'LIVE LOCATION'}
      title="Live event locations"
      subtitle="Participants choose when to share their position. Pins expire after 2 minutes without an update."
      actions={
        <Button variant={sharing ? 'danger-outline' : 'primary'} busy={action.busy} onClick={toggleShare}>
          <NavigationArrow size={16} /> {sharing ? 'Stop sharing' : 'Share my location'}
        </Button>
      }
    >
      {action.error && <ErrorBanner message={action.error} />}
      <div className="flex items-center gap-2 text-xs text-fg-muted">
        <Badge tone={ws?.isConnected ? 'accent' : 'neutral'}>
          {ws?.isConnected ? 'Live updates connected' : 'Connecting...'}
        </Badge>
      </div>
      <ResourceState
        resource={resource}
        empty={
          !resource.loading && positions.length === 0
            ? {
                icon: MapPin,
                title: 'No one is sharing right now',
                detail: 'Tap "Share my location" to let fellow attendees find you.',
              }
            : null
        }
      >
        <div className="space-y-3">
          {positions.map((pos) => (
            <Card key={pos.userId} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-base font-semibold text-fg">{pos.username}</p>
                <p className="font-mono text-xs text-fg-muted">
                  {Number(pos.latitude).toFixed(5)}, {Number(pos.longitude).toFixed(5)}
                </p>
                {pos.updatedAt && <p className="text-xs text-fg-faint">Updated {formatDate(pos.updatedAt)}</p>}
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${pos.latitude},${pos.longitude}`)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-btn border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-accent hover:bg-bg-subtle"
              >
                Open in Maps
              </a>
            </Card>
          ))}
        </div>
      </ResourceState>
    </Page>
  );
}
