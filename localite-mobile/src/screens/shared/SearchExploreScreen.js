import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { getCategories, getEvents } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { Action, EventCard, IconButton, Page, ResourceState, SearchField, SectionHeader, ui, palette } from '../../components/ui/Screen';
import { Touch } from '../../components/ui/Touch';
import SegmentedControl from '../../components/ui/SegmentedControl';

export default function SearchExploreScreen({ navigation }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [time, setTime] = useState('');
  const [price, setPrice] = useState('');
  const [nearby, setNearby] = useState(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const action = useAction();
  useEffect(() => { const timer = setTimeout(() => setQuery(search.trim()), 350); return () => clearTimeout(timer); }, [search]);
  const categories = useResource(getCategories, [], []);
  const params = { q: query || undefined, category: category || undefined, timeFilter: time || undefined, priceFilter: price || undefined,
    lat: nearby?.latitude, lng: nearby?.longitude, radius: 10, limit: 20 };
  const resource = useResource(async () => {
    const events = await getEvents(params); setPage(0); setHasMore(events.length === 20); return events;
  }, [query, category, time, price, nearby?.latitude, nearby?.longitude]);
  const more = async () => {
    const result = await action.run(() => getEvents({ ...params, page: page + 1 }));
    if (result.ok) { resource.setData(current => [...current, ...result.value]); setPage(page + 1); setHasMore(result.value.length === 20); }
  };
  const useLocation = () => action.run(async () => {
    if (nearby) { setNearby(null); return; }
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') throw new Error('Allow location access to find events within 10 km.');
    const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setNearby(location.coords);
  });
  return <Page title="Explore" subtitle="More of what you love. A little closer to home." refresh={resource.reload} loading={resource.loading}
    actions={<IconButton icon="calendar-outline" label="My events" onPress={() => navigation.navigate('MyEvents')} />}>
    <SearchField label="Search events" placeholder="Events, interests or places" value={search} onChangeText={setSearch} />
    {categories.error ? <Action secondary title="Retry categories" onPress={categories.reload} /> : null}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories} style={{ marginBottom: 22 }}>
      {[['', 'All interests'], ...(categories.data || []).map(name => [name, name])].map(([id, label]) =>
        <Touch key={id} accessibilityLabel={label} accessibilityState={{ selected: category === id }} onPress={() => setCategory(id)}
          style={[ui.chip, category === id && { backgroundColor: palette.green }]}>
          <Text style={[styles.chipText, { color: category === id ? '#fff' : palette.ink }]}>{label}</Text>
        </Touch>)}
    </ScrollView>
    <SegmentedControl label="Event date" value={time} onChange={setTime} options={[
      { value: '', label: 'Any day' }, { value: 'today', label: 'Today' }, { value: 'weekend', label: 'Weekend' },
    ]} />
    <View style={[ui.between, { marginBottom: 10, flexWrap: 'wrap' }]}>
      <View style={[ui.row, { gap: 6 }]}>{[['', 'Any price'], ['Free', 'Free'], ['Paid', 'Paid']].map(([id, label]) =>
        <Touch key={id} accessibilityState={{ selected: price === id }} onPress={() => setPrice(id)} style={styles.price}>
          <Text style={[ui.caption, price === id && { color: palette.green, fontWeight: '700' }]}>{label}</Text>
          {price === id ? <View style={styles.priceDot} /> : null}
        </Touch>)}</View>
      <Action secondary icon="navigate-outline" title={nearby ? 'Nearby on' : 'Near me'} busy={action.busy} onPress={useLocation}
        style={{ minHeight: 44, paddingVertical: 10, paddingHorizontal: 14 }} />
    </View>
    {nearby ? <Text style={ui.caption}>Within 10 km of your current location. Tap Nearby to clear.</Text> : null}
    <SectionHeader title={category || 'Discover gatherings'} />
    <ResourceState resource={resource} empty={!resource.loading && resource.data?.length === 0 ? {
      title: 'No gatherings just yet', detail: 'Try another interest, date or location.', icon: 'compass-outline',
    } : null}>
      {resource.data?.map(event => <EventCard key={event.id} event={event} onPress={() => navigation.navigate('EventDetail', { eventId: event.id })} />)}
      {hasMore ? <Action secondary title="Show more" busy={action.busy} onPress={more} /> : null}
    </ResourceState>
  </Page>;
}
const styles = StyleSheet.create({
  categories: { gap: 8, paddingRight: 4 },
  chipText: { fontSize: 14, fontWeight: '600' },
  price: { minHeight: 44, minWidth: 53, alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 4 },
  priceDot: { height: 3, width: 15, borderRadius: 2, backgroundColor: palette.green },
});
