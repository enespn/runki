/**
 * Short-lived, in-memory hand-off of the password typed on Sign up / Sign in to the e-mail
 * verification screen. Never put it in route params, storage or logs; it is cleared once used.
 */
let pending: { email: string; password: string } | null = null;

export function setPendingPassword(email: string, password: string): void {
  pending = { email, password };
}

export function takePendingPassword(email: string): string | null {
  return pending && pending.email === email ? pending.password : null;
}

export function clearPendingPassword(): void {
  pending = null;
}
