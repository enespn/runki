// Public API shapes. Distances METERS, durations SECONDS, timestamps ISO 8601.
const iso = (d) => (d ? new Date(d).toISOString() : null);

const toPathDto = (p) => ({
  id: p.id,
  name: p.name,
  start_label: p.start_label ?? null,
  end_label: p.end_label ?? null,
  start_lat: p.start_lat,
  start_lng: p.start_lng,
  end_lat: p.end_lat,
  end_lng: p.end_lng,
  current_lat: p.current_lat,
  current_lng: p.current_lng,
  total_distance: p.total_distance,
  completed_distance: p.completed_distance,
  completed: p.completed,
  completed_at: iso(p.completed_at),
  created_at: iso(p.created_at),
  updated_at: iso(p.updated_at),
});

const toRunDto = (r) => ({
  id: r.id,
  path_id: r.path_id,
  client_id: r.client_id ?? null,
  distance: r.distance,
  duration: r.duration,
  started_at: iso(r.started_at),
  ended_at: iso(r.ended_at),
  created_at: iso(r.created_at),
});

const toUserDto = (u) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  avatar_url: u.avatar_url ?? null,
  created_at: iso(u.created_at),
});

const toSessionDto = (s, { isNewUser } = {}) => ({
  access_token: s.access_token,
  refresh_token: s.refresh_token,
  expires_in: s.expires_in,
  user: toUserDto(s.user),
  ...(isNewUser === undefined ? {} : { is_new_user: isNewUser }),
});

module.exports = { toPathDto, toRunDto, toUserDto, toSessionDto };
