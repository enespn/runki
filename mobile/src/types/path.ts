/** Distances are in meters. Timestamps are ISO strings. */
export type Path = {
  id: number;
  name: string;
  start_label: string | null;
  end_label: string | null;
  start_lat: number;
  start_lng: number;
  end_lat: number;
  end_lng: number;
  current_lat: number;
  current_lng: number;
  total_distance: number;
  completed_distance: number;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CreatePathInput = {
  name: string;
  start_lat: number;
  start_lng: number;
  end_lat: number;
  end_lng: number;
  start_label?: string | null;
  end_label?: string | null;
};

export type LatLng = {
  latitude: number;
  longitude: number;
};
