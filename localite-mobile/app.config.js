const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  const servicesFile = process.env.GOOGLE_SERVICES_JSON || path.join(__dirname, 'google-services.json');
  const services = fs.existsSync(servicesFile)
    ? JSON.parse(fs.readFileSync(servicesFile, 'utf8'))
    : null;
  const client = services?.client?.find(
    (entry) => entry.client_info?.android_client_info?.package_name === config.android?.package,
  );
  if (services && !client) {
    throw new Error('The Firebase Android configuration must match android.package.');
  }
  const webClientId =
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ||
    client?.oauth_client?.find((entry) => entry.client_type === 3)?.client_id;
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
  const candidateMapsKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || '';
  const mapsKey = /^AIza[\w-]{30,}$/.test(candidateMapsKey) && !/mock|example|your_/i.test(candidateMapsKey) ? candidateMapsKey : null;
  const { googleMaps: _previousAndroidMaps, ...androidConfig } = config.android?.config || {};
  const { googleMapsApiKey: _previousIosMaps, ...iosConfig } = config.ios?.config || {};
  const plugins = (config.plugins || []).filter(
    (entry) => (Array.isArray(entry) ? entry[0] : entry) !== 'react-native-nitro-google-signin',
  );
  plugins.push([
    'react-native-nitro-google-signin',
    iosClientId
      ? { iosUrlScheme: `com.googleusercontent.apps.${iosClientId.replace(/\.apps\.googleusercontent\.com$/, '')}` }
      : {},
  ]);

  for (const plugin of [
    'expo-image-picker',
    'expo-notifications',
    'expo-audio',
    'expo-asset',
    'expo-camera',
    'expo-location',
  ]) {
    if (!plugins.some((entry) => (Array.isArray(entry) ? entry[0] : entry) === plugin)) plugins.push(plugin);
  }

  return {
    ...config,
    ios: {
      ...config.ios,
      config: { ...iosConfig, ...(mapsKey ? { googleMapsApiKey: mapsKey } : {}) },
    },
    android: {
      ...config.android,
      config: { ...androidConfig, ...(mapsKey ? { googleMaps: { apiKey: mapsKey } } : {}) },
      ...(client ? { googleServicesFile: servicesFile } : {}),
    },
    plugins,
    extra: {
      ...config.extra,
      googleSignIn: { webClientId, iosClientId },
      maps: { nativeAndroidEnabled: !!mapsKey, nativeIosEnabled: !!mapsKey },
      // Firebase client identifiers are public configuration, never Admin credentials.
      ...(client
        ? {
            firebase: {
              apiKey: client.api_key?.[0]?.current_key,
              appId: client.client_info.mobilesdk_app_id,
              projectId: services.project_info.project_id,
              authDomain: `${services.project_info.project_id}.firebaseapp.com`,
              storageBucket: services.project_info.storage_bucket,
              messagingSenderId: services.project_info.project_number,
            },
          }
        : {}),
    },
  };
};
