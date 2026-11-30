/** Server secret used to encrypt the YouTube tokens cookie (AUTH_SECRET, 32+ chars). Null when not set. */
export function authSecret(): string | null {
  const s = process.env.AUTH_SECRET;
  return s && s.length >= 32 ? s : null;
}
