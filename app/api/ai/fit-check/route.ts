import { NextResponse } from "next/server"

import { buildFitRequest, FIT_CHECK_FALLBACK, settleAnswer, type FitTruth } from "@/lib/ai/fit-check"
import { loadFitContext } from "@/lib/ai/fit-context"
import { AiError, askJson } from "@/lib/ai/provider"
import { resolveVehicleFromText } from "@/lib/ai/resolve-vehicle"
import { ApiError, handle, validationError } from "@/lib/api/errors"
import { assertSameOrigin, readJson } from "@/lib/api/origin"
import { fitState, getFitSet } from "@/lib/fit"
import { AI_LIMIT, rateLimit } from "@/lib/rate-limit"
import { vehicleLabel } from "@/lib/vehicle-label"
import { fitCheckSchema } from "@/lib/validation/ai"

// "Will this fit...?" Asks the AI using only the product's fit list; when the vehicle is known the
// fit rule (lib/fit.ts) decides and overrides a wrong AI answer. A failed AI call is a friendly
// message, never an error page (T-13). Reads: products, product_fits, vehicles.
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  rateLimit(request, "ai-fit", AI_LIMIT)
  const parsed = fitCheckSchema.safeParse(await readJson(request))
  if (!parsed.success) throw validationError(parsed.error)
  const { productId, question, vehicleId } = parsed.data

  const context = await loadFitContext(productId, vehicleId)
  if (!context) throw new ApiError("NOT_FOUND", "Product not found")
  const { product, vehicles, savedVehicle } = context

  // The vehicle named in the text wins over the pre-filled one; with neither, nothing can be verified.
  const target = resolveVehicleFromText(question, vehicles) ?? savedVehicle
  let truth: FitTruth = null
  if (target) {
    const fitSet = await getFitSet(target.id, [product.id])
    truth = { fits: fitState(product.id, fitSet, target.id) === "fits", vehicleLabel: vehicleLabel(target) }
  }

  try {
    const raw = await askJson(buildFitRequest({ productName: product.name, isUniversal: product.isUniversal, fitList: product.fitList, question }))
    const result = settleAnswer(raw, truth, product.isUniversal)
    if (result) return NextResponse.json(result)
    console.error("AI fit check failed: reply did not match the expected shape")
  } catch (error) {
    // Only the kind of failure is logged, never the prompt or the reply.
    console.error("AI fit check failed:", error instanceof AiError ? error.kind : "unexpected")
  }
  return NextResponse.json({ answer: null, message: FIT_CHECK_FALLBACK })
})
