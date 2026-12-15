import { ApiError } from "@/lib/api/errors"

// CSRF defence for every non-GET handler, on top of the SameSite=Lax cookie:
// the Origin header must match the host this request was sent to, and the body must be JSON.
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin")
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  if (!origin || !host) throw new ApiError("BAD_REQUEST", "Request origin is missing")

  let originHost: string
  try {
    originHost = new URL(origin).host
  } catch {
    throw new ApiError("BAD_REQUEST", "Request origin is invalid")
  }
  if (originHost !== host) throw new ApiError("BAD_REQUEST", "Request origin is not allowed")

  const type = request.headers.get("content-type") ?? ""
  if (!type.toLowerCase().startsWith("application/json")) {
    throw new ApiError("BAD_REQUEST", "Send the request body as JSON")
  }
}

// Reads the JSON body; a malformed body is a 400, not a 500.
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    throw new ApiError("BAD_REQUEST", "The request body is not valid JSON")
  }
}
