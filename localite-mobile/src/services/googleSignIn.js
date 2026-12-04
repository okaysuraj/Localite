import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

let sdkPromise;

export async function getGoogleIdToken() {
  if (isRunningInExpoGo()) {
    throw new Error('Google sign-in requires the installed Localite development app.');
  }
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
    throw new Error('Use the Localite Android or iOS app to sign in with Google.');
  }
  const settings = Constants.expoConfig?.extra?.googleSignIn || {};
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || settings.webClientId;
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || settings.iosClientId;
  if (!webClientId || (Platform.OS === 'ios' && !iosClientId)) {
    throw new Error('Google sign-in is not configured for this platform yet.');
  }

  sdkPromise ||= import('react-native-nitro-google-signin').catch(() => {
    sdkPromise = undefined;
    throw new Error('Install the updated Localite APK to enable Google sign-in.');
  });
  const sdk = await sdkPromise;
  try {
    sdk.GoogleOneTapSignIn.configure({
      webClientId,
      iosClientId,
      offlineAccess: false,
      autoSelectOnSignIn: false,
    });
    await sdk.GoogleOneTapSignIn.checkPlayServices();
    const result = await sdk.GoogleOneTapSignIn.presentExplicitSignIn();
    if (sdk.isCancelledResponse(result)) return null;
    if (!sdk.isSuccessResponse(result) || !result.data.idToken) {
      throw new Error('Google did not return a sign-in credential.');
    }
    const idToken = result.data.idToken;
    // Firebase owns the app session; do not retain a second Google SDK session.
    await sdk.GoogleOneTapSignIn.signOut();
    return idToken;
  } catch (error) {
    if (sdk.isErrorWithCode(error)) {
      if (error.code === sdk.statusCodes.SIGN_IN_CANCELLED) return null;
      if (error.code === sdk.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error('Update Google Play Services on your phone and try again.');
      }
      if (error.code === sdk.statusCodes.DEVELOPER_ERROR) {
        throw new Error('Google sign-in needs this APK’s signing fingerprint registered in Firebase.');
      }
      if (error.code === sdk.statusCodes.IN_PROGRESS) {
        throw new Error('Google sign-in is already in progress.');
      }
    }
    throw new Error('Google sign-in could not complete. Please try again.');
  }
}
