const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_MIN_BYTES = 8;
export const PASSWORD_MAX_BYTES = 72;
export const PASSWORD_HINT = 'At least 8 characters, with a letter and a number.';
export const NAME_MAX_LENGTH = 100;
export const CODE_LENGTH = 6;

/** Mirrors the server: e-mails are compared trimmed and lower-cased. */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/** The server limits passwords by UTF-8 byte length (bcrypt), not by characters. */
export function utf8ByteLength(value: string): number {
  let bytes = 0;
  for (const char of value) {
    const cp = char.codePointAt(0) ?? 0;
    bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/** Each validator returns an error message, or null when the value is acceptable. */
export function validateEmail(value: string): string | null {
  const email = normalizeEmail(value);
  if (!email) return 'Enter your e-mail address.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid e-mail address.';
  return null;
}

export function validateNewPassword(value: string): string | null {
  const bytes = utf8ByteLength(value);
  if (bytes < PASSWORD_MIN_BYTES) return `Use at least ${PASSWORD_MIN_BYTES} characters.`;
  if (bytes > PASSWORD_MAX_BYTES) return `Use at most ${PASSWORD_MAX_BYTES} bytes (shorter password).`;
  if (!/\p{L}/u.test(value) || !/\d/.test(value)) return 'Include at least one letter and one number.';
  return null;
}

/** Sign-in only needs a non-empty password; the server decides if it is right. */
export function validateExistingPassword(value: string): string | null {
  return value ? null : 'Enter your password.';
}

export function validateName(value: string): string | null {
  const name = value.trim();
  if (!name) return 'Enter your name.';
  if (name.length > NAME_MAX_LENGTH) return `Use at most ${NAME_MAX_LENGTH} characters.`;
  return null;
}

export function sanitizeCode(value: string): string {
  return value.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

export function validateCode(value: string): string | null {
  return sanitizeCode(value).length === CODE_LENGTH ? null : `Enter the ${CODE_LENGTH}-digit code.`;
}
