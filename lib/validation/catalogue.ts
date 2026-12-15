import * as z from "zod"

export const CATEGORIES = ["covers", "lights", "mats", "phone_mounts"] as const
export const SORTS = ["newest", "price_asc", "price_desc"] as const

export const CATEGORY_LABELS: Record<(typeof CATEGORIES)[number], string> = {
  covers: "Covers",
  lights: "Lights",
  mats: "Mats",
  phone_mounts: "Phone mounts",
}

export const SORT_LABELS: Record<(typeof SORTS)[number], string> = {
  newest: "Newest",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
}

export const SEARCH_MAX = 80
const PRICE_MAX = 10_000_000

const emptyToUndefined = (value: unknown) => (value === "" || value === null ? undefined : value)

export const catalogueQuerySchema = z
  .object({
    q: z.preprocess(emptyToUndefined, z.string().trim().min(1).max(SEARCH_MAX).optional()),
    category: z.preprocess(emptyToUndefined, z.enum(CATEGORIES).optional()),
    min: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(PRICE_MAX).optional()),
    max: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(PRICE_MAX).optional()),
    fit: z.preprocess(emptyToUndefined, z.literal("1").optional()),
    sort: z.preprocess(emptyToUndefined, z.enum(SORTS).default("newest")),
    page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  })
  .refine((q) => q.min === undefined || q.max === undefined || q.min <= q.max, {
    message: "Minimum price cannot be above the maximum",
    path: ["min"],
  })

export type CatalogueQuery = z.infer<typeof catalogueQuerySchema>

// The page never errors on a bad URL: each field that fails is dropped and falls back to its default.
export function parseCatalogueQueryLenient(raw: Record<string, string | undefined>): CatalogueQuery {
  const strict = catalogueQuerySchema.safeParse(raw)
  if (strict.success) return strict.data

  const cleaned: Record<string, string | undefined> = { ...raw }
  for (const issue of strict.error.issues) {
    const key = String(issue.path[0] ?? "")
    if (key) delete cleaned[key]
  }
  // A min above max fails on "min" only; the fallback keeps max and drops min.
  const retry = catalogueQuerySchema.safeParse(cleaned)
  return retry.success ? retry.data : catalogueQuerySchema.parse({})
}
