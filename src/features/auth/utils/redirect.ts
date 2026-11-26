/** Only same-site relative paths are accepted as post-login destinations (no open redirect). */
export function sanitizeRedirect(value: unknown, fallback = '/minha-conta'): string {
  if (typeof value !== 'string') return fallback;
  return /^\/(?!\/)[\w\-/]*$/.test(value) ? value : fallback;
}
