import type { MapStyleElement } from 'react-native-maps';

/** Google Maps night style tuned to the app's dark palette (Android / Google provider). */
export const darkMapStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: '#181219' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#85798A' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#181219' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#2E2431' }] },
  {
    featureType: 'administrative.country',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#4A3B4F' }],
  },
  {
    featureType: 'administrative.country',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#BDB3C0' }],
  },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#BDB3C0' }],
  },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2A202D' }] },
  { featureType: 'road', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#1D161F' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0E0A0F' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4A3B4F' }] },
];
