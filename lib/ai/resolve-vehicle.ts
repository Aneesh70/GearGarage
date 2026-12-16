// Finds which vehicle a typed question is about, so the fit rule can check it ("2022 Swift" is
// Maruti Suzuki Swift 2022). It only answers when exactly one vehicle matches; otherwise null.

export type KnownVehicle = { id: number; brand: string; model: string; year: number }

const words = (text: string) => text.toLowerCase().match(/[a-z0-9]+/g) ?? []

export function resolveVehicleFromText(text: string, vehicles: KnownVehicle[]): KnownVehicle | null {
  const typed = new Set(words(text))

  // Pass 1: every word of the model name is in the text ("Pulsar 150"). Pass 2: its first word ("Pulsar").
  const byModel = (matches: (model: string[]) => boolean) => vehicles.filter((v) => matches(words(v.model)))
  let candidates = byModel((model) => model.length > 0 && model.every((word) => typed.has(word)))
  if (candidates.length === 0) candidates = byModel((model) => model.length > 0 && typed.has(model[0]))
  if (candidates.length === 0) return null

  // Several models can still match (for example "Swift" and "Swift Dzire"); keep the longest model name.
  const longest = Math.max(...candidates.map((v) => words(v.model).length))
  candidates = candidates.filter((v) => words(v.model).length === longest)

  const years = (text.match(/\b(?:19|20)\d{2}\b/g) ?? []).map(Number)
  if (years.length > 0) candidates = candidates.filter((v) => years.includes(v.year))

  // Two brands or two years left means the question is ambiguous: do not guess.
  return candidates.length === 1 ? candidates[0] : null
}
