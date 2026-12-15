// `next` is where to send the user after login. Only a same-site path is accepted, so a link
// like /login?next=https://evil.example cannot turn the login page into an open redirect.
export function safeNext(value: string | string[] | null | undefined): string {
  const next = Array.isArray(value) ? value[0] : value
  if (typeof next !== "string" || next.length === 0 || next.length > 500) return "/"
  if (!next.startsWith("/")) return "/"
  // "//host" and "/\host" are treated as another site by browsers.
  if (next.startsWith("//") || next.startsWith("/\\")) return "/"
  // Control characters (including tabs and newlines) can hide a second slash.
  if (/[\u0000-\u001f\u007f]/.test(next)) return "/"
  return next
}
