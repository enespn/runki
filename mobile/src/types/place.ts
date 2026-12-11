/** Geocoding result. `name` is short (e.g. "Istanbul"), `label` is long (e.g. "Istanbul, Turkey"). */
export type Place = {
  name: string;
  label: string;
  lat: number;
  lng: number;
};
