import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Dynamic Expo config. Secrets / per-environment values come from the environment:
 *  - local dev: mobile/.env.local (loaded by the Expo CLI)
 *  - EAS builds: EAS environment variables (see eas.json)
 *
 *  GOOGLE_MAPS_ANDROID_API_KEY   Google Maps SDK for Android key (Android only; iOS uses Apple Maps).
 *  EXPO_PUBLIC_API_URL           Backend base URL (inlined into the JS bundle).
 *  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID  Google OAuth web client ID (Android Google sign-in).
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Runki',
  slug: 'runki',
  owner: 'enespn',
  extra: { eas: { projectId: 'ade7020c-0a1b-40a7-a648-c40c8b1b5e22' } },
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'runki',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  ios: {
    // iPhone only.
    supportsTablet: false,
    bundleIdentifier: 'com.runki.app',
    infoPlist: {
      // We only use HTTPS (exempt encryption).
      ITSAppUsesNonExemptEncryption: false,
      // Purpose strings: expo-location plugin below.
    },
    // Required-reason API declarations (Apple privacy manifest), merged with the SDK/pod manifests.
    // Reasons match what node_modules/* PrivacyInfo.xcprivacy files and the Expo guide declare.
    privacyManifests: {
      NSPrivacyAccessedAPITypes: [
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp', NSPrivacyAccessedAPITypeReasons: ['C617.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults', NSPrivacyAccessedAPITypeReasons: ['CA92.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime', NSPrivacyAccessedAPITypeReasons: ['35F9.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace', NSPrivacyAccessedAPITypeReasons: ['E174.1'] },
      ],
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
    package: 'com.runki.app',
    allowBackup: false,
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
    config: {
      googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY },
    },
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'FOREGROUND_SERVICE',
      'FOREGROUND_SERVICE_LOCATION',
    ],
  },
  web: {
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#ffffff',
        dark: { backgroundColor: '#000000' },
      },
    ],
    // Google Sign-In is Android-only (iOS offers e-mail/password, App Store 4.8), so the
    // @react-native-google-signin config plugin (iOS URL scheme only) is intentionally not used.
    'expo-secure-store',
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Runki uses your location while you run to measure the real distance you cover and add it to your virtual route.',
        locationAlwaysAndWhenInUsePermission:
          'Runki uses your location in the background during a run, even when the screen is off or Runki is not in the foreground, so your distance keeps being measured. It is only used while a run is active.',
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
        isIosBackgroundLocationEnabled: true,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
