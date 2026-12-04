import { Alert } from 'react-native';
import { request } from '../api/apiClient';

export async function pickPhoto(camera = false) {
  let ImagePicker;
  try { ImagePicker = await import('expo-image-picker'); }
  catch { throw new Error('Install the new development build to use the camera and photo library.'); }
  if (camera) {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Allow camera access to take a photo.');
  }
  const result = await (camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({
    mediaTypes: ['images'], allowsEditing: true, quality: 0.8,
  });
  if (result.canceled) return null;
  const asset = result.assets?.[0];
  if (!asset?.uri) throw new Error('Could not read that photo.');
  if (asset.fileSize > 10 * 1024 * 1024) throw new Error('Choose a photo smaller than 10 MB.');
  return asset;
}
export function choosePhoto() {
  return new Promise(resolve => Alert.alert('Add a photo', 'Choose where your photo comes from.', [
    { text: 'Camera', onPress: () => resolve('camera') },
    { text: 'Photo library', onPress: () => resolve('library') },
    { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
  ], { cancelable: true, onDismiss: () => resolve(null) }));
}
export async function uploadMedia(asset, { purpose, eventId, recipientId }) {
  const body = new FormData();
  body.append('file', { uri: asset.uri, name: asset.fileName || (purpose === 'voice' ? 'recording.m4a' : 'photo.jpg'),
    type: asset.mimeType || (purpose === 'voice' ? 'audio/mp4' : 'image/jpeg') });
  body.append('purpose', purpose);
  if (eventId) body.append('eventId', String(eventId));
  if (recipientId) body.append('recipientId', String(recipientId));
  return request('/media', { method: 'POST', data: body, headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 });
}
export async function selectAndUpload(options) {
  const source = await choosePhoto();
  if (!source) return null;
  const asset = await pickPhoto(source === 'camera');
  return asset ? uploadMedia(asset, options) : null;
}

export async function discardRecording(uri) {
  if (!uri) return;
  const { File, Paths } = await import('expo-file-system');
  const file = new File(uri);
  if (file.uri.startsWith(Paths.cache.uri) && file.exists) file.delete();
}
