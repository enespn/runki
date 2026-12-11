/** Formats a distance given in meters as kilometers, e.g. 12345 -> "12.3 km". */
export function formatKm(meters: number, fractionDigits = 1): string {
  const km = (Number.isFinite(meters) ? meters : 0) / 1000;
  return `${km.toFixed(fractionDigits)} km`;
}

/** Returns completed/total as a 0..1 fraction (safe for total <= 0). */
export function progressFraction(completed: number, total: number): number {
  if (!(total > 0)) return 0;
  return Math.min(1, Math.max(0, completed / total));
}

export function formatPercent(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}

export function formatCoordinate(value: number): string {
  return value.toFixed(5);
}

const MONTHS_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/** "Nov 5, 2026" */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return `${MONTHS_EN[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** "Nov 5, 2026, 14:05" */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${formatDate(iso)}, ${hh}:${mm}`;
}

/** Seconds -> "32:10" or "1:02:03". */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** Pace in min/km, e.g. "5:30 /km". Returns "-" when it cannot be computed. */
export function formatPace(distanceMeters: number, durationSeconds: number): string {
  if (!(distanceMeters > 0) || !(durationSeconds > 0)) return '-';
  const secPerKm = Math.round(durationSeconds / (distanceMeters / 1000));
  const m = Math.floor(secPerKm / 60);
  const s = secPerKm % 60;
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

/** Pace as "5:30" from seconds per km; "--:--" when unknown. */
export function formatPaceValue(secPerKm: number | null): string {
  if (secPerKm == null || !Number.isFinite(secPerKm) || secPerKm <= 0) return '--:--';
  const total = Math.round(secPerKm);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** "Istanbul → Milan", or null when either label is missing. */
export function formatRouteLabels(
  startLabel: string | null | undefined,
  endLabel: string | null | undefined,
): string | null {
  if (!startLabel || !endLabel) return null;
  return `${startLabel} → ${endLabel}`;
}

/** Pace in min/km from seconds per km, e.g. "5:30 /km"; "-" when unknown. */
export function formatPaceLabel(secPerKm: number | null | undefined): string {
  if (secPerKm == null || !Number.isFinite(secPerKm) || secPerKm <= 0) return '-';
  return `${formatPaceValue(secPerKm)} /km`;
}

/** Compact total time: 45 -> "45s", 3720 -> "1h 2m", 90000 -> "25h 0m". */
export function formatDurationCompact(totalSeconds: number): string {
  const s = Math.max(0, Math.round(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

/** "YYYY-MM-DD" -> "Nov 10" (no time zone shifts: the string is parsed as plain parts). */
export function formatWeekLabel(weekStart: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(weekStart);
  if (!match) return '';
  return `${MONTHS_EN[Number(match[2]) - 1] ?? ''} ${Number(match[3])}`;
}
