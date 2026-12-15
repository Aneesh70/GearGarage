// One place for admin form and button calls: returns the server's message and field errors
// in the shared error format, or a friendly message when the server cannot be reached.
export type AdminResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; fields: Record<string, string> }

export async function adminRequest<T = unknown>(method: string, url: string, body?: unknown): Promise<AdminResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const json = await response.json().catch(() => null)
    if (!response.ok) {
      return {
        ok: false,
        message: json?.error?.message ?? "Could not save. Please try again.",
        fields: json?.error?.fields ?? {},
      }
    }
    return { ok: true, data: json as T }
  } catch {
    return { ok: false, message: "Could not reach the server. Check your connection and try again.", fields: {} }
  }
}
