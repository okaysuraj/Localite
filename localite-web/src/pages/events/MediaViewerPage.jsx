import { formatDate } from '../../utils/format';
import { useParams } from 'react-router-dom';
import { Images, UploadSimple } from '@phosphor-icons/react';
import { getEventById, getEventMedia } from '../../services/api';
import { uploadMedia } from '../../services/media';
import { useAction, useResource } from '../../hooks/useResource';
import { AuthMedia } from '../../components/AuthMedia';
import { ErrorBanner, Page, ResourceState } from '../../components/UI';

export default function MediaViewerPage() {
  const { eventId: rawId, id } = useParams();
  const eventId = Number(rawId || id);
  const action = useAction();

  const resource = useResource(async () => {
    const [event, media] = await Promise.all([getEventById(eventId), getEventMedia(eventId)]);
    return { event, media };
  }, [eventId]);

  const handleUpload = async (file) => {
    if (!file) return;
    const res = await action.run(() => uploadMedia(file, { purpose: 'event', eventId }));
    if (res.ok) await resource.reload();
  };

  const media = resource.data?.media || [];

  return (
    <Page
      maxWidth="max-w-5xl"
      eyebrow={resource.data?.event?.title || 'MEMORIES'}
      title="Shared memories"
      subtitle="Photos shared by attendees of this gathering."
      actions={
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-btn bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">
          <UploadSimple size={16} />
          <span>{action.busy ? 'Uploading...' : 'Add photo'}</span>
          <input
            type="file"
            accept="image/*"
            disabled={action.busy}
            className="hidden"
            onChange={(e) => {
              void handleUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
      }
    >
      {action.error && <ErrorBanner message={action.error} />}
      <ResourceState
        resource={resource}
        empty={
          !resource.loading && media.length === 0
            ? {
                icon: Images,
                title: 'No memories shared yet',
                detail: 'Hosts and checked-in attendees can add photos from the event.',
              }
            : null
        }
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {media.map((item) => (
            <div key={item.id} className="overflow-hidden rounded-card border border-border bg-surface">
              <div className="aspect-square bg-bg-subtle">
                <AuthMedia
                  src={item.mediaUrl}
                  alt={`Shared by ${item.uploader?.username || 'member'}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="px-4 py-3 text-xs text-fg-muted">
                <p className="font-semibold text-fg">{item.uploader?.username || 'Member'}</p>
                {item.uploadedAt && <p>{formatDate(item.uploadedAt)}</p>}
              </div>
            </div>
          ))}
        </div>
      </ResourceState>
    </Page>
  );
}
