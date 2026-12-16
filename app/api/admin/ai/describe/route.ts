import { NextResponse } from "next/server"

import { buildDescribeRequest, DESCRIBE_FALLBACK, parseDraft } from "@/lib/ai/describe"
import { AiError, askJson } from "@/lib/ai/provider"
import { handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { requireAdminApi } from "@/lib/auth/guards"
import { AI_LIMIT, rateLimit } from "@/lib/rate-limit"
import { describeSchema } from "@/lib/validation/ai"

// Drafts a product description from its name and category (O-6). Returns the draft only; nothing
// is saved. A failed AI call is a friendly message, never an error page. No database access.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await requireAdminApi()
  rateLimit(request, "ai-describe", AI_LIMIT)
  const parsed = describeSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)

  try {
    const description = parseDraft(await askJson(buildDescribeRequest(parsed.data.name, parsed.data.category)))
    if (description) return NextResponse.json({ description })
    console.error("AI description failed: reply did not match the expected shape")
  } catch (error) {
    // Only the kind of failure is logged, never the prompt or the reply.
    console.error("AI description failed:", error instanceof AiError ? error.kind : "unexpected")
  }
  return NextResponse.json({ description: null, message: DESCRIBE_FALLBACK })
})
