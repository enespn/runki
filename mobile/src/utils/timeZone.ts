/** The device's IANA time zone, e.g. "Europe/Istanbul" (falls back to UTC). */
export function getDeviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
