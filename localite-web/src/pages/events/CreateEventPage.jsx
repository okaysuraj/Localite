import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Image as ImageIcon, NavigationArrow } from '@phosphor-icons/react';
import { createEvent, getCategories, getEventById, updateEvent } from '../../services/api';
import { uploadMedia } from '../../services/media';
import { useAction, useResource } from '../../hooks/useResource';
import { AuthMedia } from '../../components/AuthMedia';
import {
  Button,
  Card,
  ErrorBanner,
  Field,
  LoadingState,
  Page,
  SegmentedControl,
  StepProgress,
  TextArea,
} from '../../components/UI';

const INITIAL = {
  title: '',
  description: '',
  category: '',
  date: '',
  location: '',
  rules: '',
  eventType: 'Public',
  maxAttendees: '',
  cost: '0',
  imageUrl: '',
  recurrence: 'NONE',
  recurrenceEndDate: '',
  latitude: null,
  longitude: null,
};

const STEPS = ['Basics', 'Schedule', 'Place', 'Details'];

function toLocalDateTimeInput(value) {
  if (!value) return '';
  return String(value).slice(0, 16);
}

export default function CreateEventPage() {
  const { id } = useParams();
  const eventId = id ? Number(id) : null;
  const navigate = useNavigate();
  const action = useAction();
  const categories = useResource(getCategories, [], []);
  const [form, setForm] = useState(INITIAL);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(!!eventId);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!eventId) return undefined;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return getEventById(eventId);
      })
      .then((event) => {
        if (!active) return;
        setForm({
          title: event.title || '',
          description: event.description || '',
          category: event.category || '',
          date: toLocalDateTimeInput(event.date),
          location: event.location || '',
          rules: event.rules || '',
          eventType: event.eventType || 'Public',
          maxAttendees: event.maxAttendees ? String(event.maxAttendees) : '',
          cost: String(event.cost ?? 0),
          imageUrl: event.imageUrl || '',
          recurrence: event.recurrence || 'NONE',
          recurrenceEndDate: toLocalDateTimeInput(event.recurrenceEndDate),
          latitude: event.latitude ?? null,
          longitude: event.longitude ?? null,
        });
      })
      .catch((err) => {
        if (active) setLoadError(err.message || 'Could not load event.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const uploadCover = async (file) => {
    if (!file) return;
    const res = await action.run(() =>
      uploadMedia(file, { purpose: 'event-cover', eventId: eventId || undefined }),
    );
    if (res.ok && res.value?.url) set('imageUrl', res.value.url);
  };

  const detectLocation = () =>
    action.run(
      () =>
        new Promise((resolve, reject) => {
          if (!navigator.geolocation) {
            reject(new Error('Geolocation is not supported in this browser.'));
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setForm((prev) => ({
                ...prev,
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
              }));
              resolve();
            },
            () => reject(new Error('Allow location access to attach coordinates.')),
            { timeout: 10000 },
          );
        }),
    );

  const submit = async () => {
    if (!form.title.trim() || !form.date || !form.location.trim()) {
      action.setError('Add a title, date & time, and location.');
      return;
    }
    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      category: form.category.trim() || undefined,
      date: form.date.length === 16 ? `${form.date}:00` : form.date,
      location: form.location.trim(),
      rules: form.rules.trim() || undefined,
      eventType: form.eventType,
      maxAttendees: form.maxAttendees ? Number(form.maxAttendees) : 0,
      cost: form.cost ? Number(form.cost) : 0,
      imageUrl: form.imageUrl.trim() || undefined,
      recurrence: eventId ? 'NONE' : form.recurrence,
      recurrenceEndDate:
        !eventId && form.recurrence !== 'NONE' && form.recurrenceEndDate
          ? form.recurrenceEndDate.length === 16
            ? `${form.recurrenceEndDate}:00`
            : form.recurrenceEndDate
          : null,
      latitude: form.latitude,
      longitude: form.longitude,
    };
    const res = await action.run(() =>
      eventId ? updateEvent(eventId, payload) : createEvent(payload),
    );
    if (res.ok && res.value?.id) {
      navigate(`/events/${res.value.id}`, { replace: true });
    }
  };

  if (loading) return <LoadingState label="Loading event..." />;

  return (
    <Page
      maxWidth="max-w-2xl"
      eyebrow={eventId ? 'EDIT GATHERING' : 'ORGANIZE'}
      title={eventId ? 'Update your gathering' : 'Bring people together'}
      subtitle="Share the plan. Your neighbors will handle the rest."
    >
      <StepProgress steps={STEPS} current={step} />
      {loadError && <ErrorBanner message={loadError} />}
      {action.error && <ErrorBanner message={action.error} />}

      <Card className="space-y-4">
        {step === 0 && (
          <>
            <Field
              label="Event title"
              placeholder="Sunday morning tennis"
              maxLength={150}
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
            />
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-fg">Category</span>
              <input
                list="localite-categories"
                placeholder="Choose or enter a category"
                value={form.category}
                onChange={(e) => set('category', e.target.value)}
                className="w-full rounded-input border border-border bg-surface px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
              <datalist id="localite-categories">
                {(categories.data || []).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <TextArea
              label="Description"
              rows={4}
              maxLength={255}
              placeholder="What should people expect?"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
            <div className="space-y-2">
              <span className="block text-sm font-medium text-fg">Cover image</span>
              {form.imageUrl && (
                <AuthMedia
                  src={form.imageUrl}
                  alt="Cover preview"
                  className="max-h-52 w-full rounded-2xl border border-border object-cover"
                />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-btn border border-border bg-surface px-4 py-2 text-sm font-semibold text-fg hover:bg-bg-subtle">
                <ImageIcon size={18} />
                <span>{form.imageUrl ? 'Change cover photo' : 'Upload cover photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => uploadCover(e.target.files?.[0])}
                />
              </label>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <Field
              label="Date and time"
              type="datetime-local"
              value={form.date}
              onChange={(e) => set('date', e.target.value)}
            />
            {!eventId && (
              <>
                <div className="space-y-1.5">
                  <span className="block text-sm font-medium text-fg">Repeat</span>
                  <SegmentedControl
                    label="Recurrence"
                    value={form.recurrence}
                    onChange={(v) => set('recurrence', v)}
                    options={[
                      { value: 'NONE', label: 'Once' },
                      { value: 'DAILY', label: 'Daily' },
                      { value: 'WEEKLY', label: 'Weekly' },
                      { value: 'MONTHLY', label: 'Monthly' },
                    ]}
                  />
                </div>
                {form.recurrence !== 'NONE' && (
                  <Field
                    label="Repeat until"
                    type="datetime-local"
                    hint="Up to 24 occurrences are created."
                    value={form.recurrenceEndDate}
                    onChange={(e) => set('recurrenceEndDate', e.target.value)}
                  />
                )}
              </>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <Field
              label="Location"
              placeholder="Venue name or address"
              maxLength={255}
              value={form.location}
              onChange={(e) => set('location', e.target.value)}
            />
            <div className="space-y-2 rounded-2xl bg-bg-subtle p-4">
              <p className="text-xs font-medium text-fg-muted">
                {form.latitude != null && form.longitude != null
                  ? `Coordinates attached: ${Number(form.latitude).toFixed(5)}, ${Number(form.longitude).toFixed(5)}`
                  : 'Attach GPS coordinates so nearby filters and live maps work accurately.'}
              </p>
              <Button variant="secondary" size="sm" busy={action.busy} onClick={detectLocation}>
                <NavigationArrow size={15} /> Use my current location
              </Button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-fg">Visibility</span>
              <SegmentedControl
                label="Event visibility"
                value={form.eventType}
                onChange={(v) => set('eventType', v)}
                options={[
                  { value: 'Public', label: 'Public' },
                  { value: 'Private', label: 'Private (invite only)' },
                ]}
              />
            </div>
            <Field
              label="Capacity (0 or blank for unlimited)"
              type="number"
              min="0"
              value={form.maxAttendees}
              onChange={(e) => set('maxAttendees', e.target.value)}
            />
            <Field
              label="Fee (USD)"
              type="number"
              min="0"
              step="0.01"
              value={form.cost}
              onChange={(e) => set('cost', e.target.value)}
              hint="Paid booking is not available yet. Events with a fee above $0 cannot issue tickets until payments are enabled."
            />
            <TextArea
              label="Rules or notes (optional)"
              rows={3}
              maxLength={255}
              placeholder="What to bring, skill level, parking..."
              value={form.rules}
              onChange={(e) => set('rules', e.target.value)}
            />
          </>
        )}

        <div className="flex items-center justify-between gap-3 pt-2">
          <Button
            variant="secondary"
            disabled={step === 0 || action.busy}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>
              Continue
            </Button>
          ) : (
            <Button busy={action.busy} onClick={submit}>
              {eventId ? 'Save changes' : 'Publish gathering'}
            </Button>
          )}
        </div>
      </Card>
    </Page>
  );
}
