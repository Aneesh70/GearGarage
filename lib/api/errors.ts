import { NextResponse } from "next/server"
import { ZodError } from "zod"

// Shared error format for every route handler (docs/design/05, section 3).
export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION"
  | "RATE_LIMITED"
  | "SERVER_ERROR"

const STATUS: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION: 422,
  RATE_LIMITED: 429,
  SERVER_ERROR: 500,
}

export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly fields?: Record<string, string>
  readonly headers?: Record<string, string>
  // Extra structured information for the browser, for example which items are short on stock.
  readonly details?: unknown

  constructor(
    code: ApiErrorCode,
    message: string,
    options: { fields?: Record<string, string>; headers?: Record<string, string>; details?: unknown } = {},
  ) {
    super(message)
    this.code = code
    this.fields = options.fields
    this.headers = options.headers
    this.details = options.details
  }
}

// One message per field, taken from a failed Zod parse.
export function fieldErrors(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form"
    if (!(key in fields)) fields[key] = issue.message
  }
  return fields
}

export function validationError(error: ZodError): ApiError {
  const fields = fieldErrors(error)
  const first = Object.values(fields)[0] ?? "Please check the form"
  return new ApiError("VALIDATION", first, { fields })
}

// Wraps a route handler: thrown ApiErrors become the shared JSON format; anything else is
// logged on the server and returned as a generic 500 with no details.
export function handle<Args extends unknown[]>(
  fn: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args: Args) => {
    try {
      return await fn(...args)
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json(
          {
            error: {
              code: error.code,
              message: error.message,
              ...(error.fields && { fields: error.fields }),
              ...(error.details !== undefined && { details: error.details }),
            },
          },
          { status: STATUS[error.code], headers: error.headers },
        )
      }
      console.error("Unhandled route error:", error instanceof Error ? error.message : error)
      return NextResponse.json(
        { error: { code: "SERVER_ERROR", message: "Something went wrong. Please try again." } },
        { status: 500 },
      )
    }
  }
}
