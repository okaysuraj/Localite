import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Text, View, Platform, Linking } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { getLiveLocations, stopLiveLocation, updateLiveLocation } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { useWebSocket } from '../../context/WebSocketContext';
import { Action, Card, Page, ResourceState, ui } from '../../components/ui/Screen';
export default function LiveMapTrackingScreen({ route }) {
  const eventId = route.params?.eventId;
  const nativeMap = Platform.OS !== 'android' || Constants.expoConfig?.extra?.maps?.nativeAndroidEnabled;
  const { isConnected, stompClient } = useWebSocket();
  const watcher = useRef(null);
  const focused = useRef(false);
  const { user } = useAuth();
  const coordinates = coords => ({ latitude: user.preciseLocation ? coords.latitude : Number(coords.latitude.toFixed(2)), longitude: user.preciseLocation ? coords.longitude : Number(coords.longitude.toFixed(2)) });
  const [sharing, setSharing] = useState(false);
  const [locationError, setLocationError] = useState('');
  const action = useAction();
  const resource = useResource(() => {
    if (!eventId) throw new Error('Choose an event to view live locations.');
    return getLiveLocations(eventId);
  }, [eventId]);
  const stop = async () => {
    watcher.current?.remove(); watcher.current = null; setSharing(false);
    if (eventId) await stopLiveLocation(eventId);
  };
  useEffect(() => {
    if (!isConnected || !stompClient || !eventId) return;
    const subscription = stompClient.subscribe(`/topic/event/${eventId}/location`, () => { void resource.reload(); });
    return () => subscription.unsubscribe();
  }, [eventId, isConnected, stompClient]);
  useFocusEffect(useCallback(() => { focused.current = true; return () => { focused.current = false; void stop().catch(() => {}); }; }, [eventId]));
  useEffect(() => {
    const background = AppState.addEventListener('change', state => {
      if (state !== 'active') void stop().catch(() => {});
    });
    return () => { background.remove(); watcher.current?.remove(); watcher.current = null; if (eventId) void stopLiveLocation(eventId).catch(() => {}); };
  }, [eventId]);
  const start = () => action.run(async () => {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) throw new Error('Allow location access to share your position.');
    const first = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    if (!focused.current) return;
    await updateLiveLocation(eventId, coordinates(first.coords));
    const subscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 10000, distanceInterval: 15 }, async result => {
      if (!focused.current) return;
      try { await updateLiveLocation(eventId, coordinates(result.coords)); setLocationError(''); }
      catch (error) { setLocationError(error.message); }
    });
    if (!focused.current) { subscription.remove(); await stopLiveLocation(eventId); return; }
    watcher.current = subscription; setSharing(true); await resource.reload();
  });
  return <Page title="Live event location" refresh={resource.reload} loading={resource.loading}>
    <Text style={ui.muted}>Sharing is optional and stops when you leave this screen or put the app in the background. Positions expire after two minutes.</Text>
    <Action title={sharing ? 'Stop sharing' : 'Share while this screen is open'} busy={action.busy} onPress={sharing ? () => action.run(stop) : start} />
    {locationError ? <Text style={ui.error}>{locationError}</Text> : null}
    <ResourceState resource={resource} empty={resource.data?.length === 0 ? { title: 'Nobody is sharing a location yet' } : null}>
      {nativeMap && resource.data?.length ? <MapView style={{ height: 320, width: '100%', borderRadius: 20 }}
        initialRegion={{ latitude: resource.data[0].latitude, longitude: resource.data[0].longitude, latitudeDelta: 0.03, longitudeDelta: 0.03 }}>
        {resource.data.map(person => <Marker key={person.userId} coordinate={{ latitude: person.latitude, longitude: person.longitude }} title={person.username} />)}
      </MapView> : null}
      {resource.data?.map(person => <Card key={person.userId}><Text style={ui.heading}>{person.username}</Text>
        <Text style={ui.caption}>Updated {new Date(person.updatedAt).toLocaleTimeString()}</Text>
        <Action secondary title="Open in Maps" onPress={() => action.run(() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${person.latitude},${person.longitude}`))} /></Card>)}
    </ResourceState>
  </Page>;
}
