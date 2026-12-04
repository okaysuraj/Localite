import DateTimeField from '../../components/ui/DateTimeField';
import StepProgress from '../../components/ui/StepProgress';
import SegmentedControl from '../../components/ui/SegmentedControl';
import { useEffect, useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import { createEvent, getEventById, updateEvent } from '../../services/api';
import { selectAndUpload } from '../../services/media';
import { useAction } from '../../hooks/useResource';
import { Action, Card, Field, Heading, Page, ui, palette } from '../../components/ui/Screen';
import { MediaImage } from '../../components/MediaImage';

const initial = { title: '', description: '', category: '', date: '', location: '', rules: '', eventType: 'Public',
  maxAttendees: '', cost: '0', imageUrl: '', recurrence: 'NONE', recurrenceEndDate: '', latitude: null, longitude: null };
export default function CreateEventScreen({ navigation, route }) {
  const eventId = route.params?.eventId;
  const [form, setForm] = useState(initial);
  const [step, setStep] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(!!eventId);
  const action = useAction();
  const field = (name, value) => setForm(current => ({ ...current, [name]: value }));
  useEffect(() => {
    let active = true;
    if (!eventId) { setForm(initial); setLoading(false); return; }
    setLoading(true);
    getEventById(eventId).then(event => { if (active) setForm({ ...initial, ...event,
      maxAttendees: String(event.maxAttendees), cost: String(event.cost || 0), date: event.date?.slice(0, 16) || '', recurrence: 'NONE' }); })
      .catch(error => { if (active) setLoadError(error.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [eventId]);
  const save = async () => {
    const capacity = form.maxAttendees === '' ? 0 : Number(form.maxAttendees);
    const cost = Number(form.cost || 0);
    if (!form.title.trim() || !form.location.trim() || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(form.date) || Number.isNaN(new Date(form.date).getTime())) {
      Alert.alert('Check event details', 'Add a title, location and date in YYYY-MM-DDTHH:mm format.'); return;
    }
    if (!Number.isInteger(capacity) || capacity < 0 || !Number.isFinite(cost) || cost < 0) {
      Alert.alert('Check capacity and price', 'Use a whole number for places and a nonnegative price.'); return;
    }
    const payload = { ...form, title: form.title.trim(), location: form.location.trim(), maxAttendees: capacity, cost,
      date: form.date.length === 16 ? form.date + ':00' : form.date,
      recurrenceEndDate: form.recurrence === 'NONE' ? null : form.recurrenceEndDate.length === 16 ? form.recurrenceEndDate + ':00' : form.recurrenceEndDate };
    const result = await action.run(() => eventId ? updateEvent(eventId, payload) : createEvent(payload));
    if (result.ok) {
      setForm(initial); setStep(0);
      Alert.alert(eventId ? 'Event updated' : 'Your event is published', 'Your changes are saved.');
      if (eventId) navigation.goBack(); else navigation.navigate('MainApp', { screen: 'Events' });
    }
  };
  const cover = () => action.run(async () => {
    const media = await selectAndUpload({ purpose: 'cover' }); if (media) field('imageUrl', media.url);
  });
  const location = () => action.run(async () => {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) throw new Error('Allow location access to add coordinates.');
    const result = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setForm(current => ({ ...current, latitude: result.coords.latitude, longitude: result.coords.longitude }));
  });
  return <Page title={eventId ? 'Edit gathering' : 'Bring people together.'} subtitle="A good plan is the start of a great connection.">
    {loading ? <Text style={ui.muted}>Loading your event…</Text> : loadError ? <Text style={ui.error}>{loadError}</Text> : <>
      <StepProgress steps={['Details', 'Time & place', 'Guests', 'Review']} step={step} />
      {step === 0 ? <>
        <Field label="Event name" value={form.title} onChangeText={value => field('title', value)} placeholder="What brings everyone together?" maxLength={150} />
        <Field label="Interest or sport" value={form.category} onChangeText={value => field('category', value)} placeholder="Art, running, tennis…" maxLength={80} />
        <Field label="Description" value={form.description} onChangeText={value => field('description', value)} placeholder="What should your guests know?" multiline maxLength={255} />
        <Text style={[ui.label, { marginBottom: 10 }]}>Who can discover this gathering?</Text><SegmentedControl value={form.eventType} onChange={value => field('eventType', value)} options={[{ value: 'Public', label: 'Public' }, { value: 'Private', label: 'Private' }]} />
      </> : step === 1 ? <>
        <DateTimeField label="Date & time" value={form.date} onChange={value => field('date', value)} />
        <Field label="Place" value={form.location} onChangeText={value => field('location', value)} placeholder="Venue and address" maxLength={255} />
        <Action secondary title={form.latitude != null ? 'Update venue coordinates' : 'Use current location for coordinates'} busy={action.busy} onPress={location} />
        {form.latitude != null ? <Text style={ui.caption}>Coordinates added. Make sure this is your event venue.</Text> : null}
        <Heading>Cover photo</Heading>{form.imageUrl ? <MediaImage uri={form.imageUrl} style={ui.cover} /> : null}
        <Action secondary title={form.imageUrl ? 'Change cover photo' : 'Add cover photo'} busy={action.busy} onPress={cover} />
        {!eventId ? <>
          <Heading>Repeat</Heading><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{['NONE', 'DAILY', 'WEEKLY', 'MONTHLY'].map(value =>
            <Action key={value} title={value === 'NONE' ? 'Once' : value.toLowerCase()} secondary={form.recurrence !== value} onPress={() => field('recurrence', value)} />)}</View>
          {form.recurrence !== 'NONE' ? <DateTimeField label="Repeat until" value={form.recurrenceEndDate} onChange={value => field('recurrenceEndDate', value)} /> : null}
        </> : null}
      </> : step === 2 ? <>
        <Field label="Number of places (0 for unlimited)" value={form.maxAttendees} onChangeText={value => field('maxAttendees', value)} keyboardType="number-pad" placeholder="0" />
        <Field label="Event fee" value={form.cost} onChangeText={value => field('cost', value)} keyboardType="decimal-pad" />
        {Number(form.cost) > 0 ? <Text style={ui.muted}>Paid booking is unavailable. Guests will be able to view this event but cannot buy tickets yet.</Text> : null}
        <Field label="House rules" value={form.rules} onChangeText={value => field('rules', value)} multiline maxLength={255} placeholder="Anything guests should bring or know?" />
      </> : <Card><Heading>{form.title || 'Add an event name'}</Heading><Text style={ui.muted}>{form.date}</Text>
        <Text style={ui.muted}>{form.location}</Text><Text style={ui.muted}>{form.description}</Text>
        <Text style={ui.caption}>{form.eventType} · {Number(form.cost) > 0 ? 'Paid booking unavailable' : 'Free'} · {form.maxAttendees || 'Unlimited'} places</Text>
        {form.recurrence !== 'NONE' ? <Text style={ui.caption}>Repeats {form.recurrence.toLowerCase()}, up to 24 occurrences</Text> : null}
      </Card>}
      <View style={ui.between}>{step > 0 ? <Action secondary title="Back" disabled={action.busy} onPress={() => setStep(step - 1)} /> : <View />}
        <Action title={step < 3 ? 'Continue' : eventId ? 'Save changes' : 'Publish gathering'} busy={action.busy}
          onPress={step < 3 ? () => setStep(step + 1) : save} /></View>
    </>}
  </Page>;
}
