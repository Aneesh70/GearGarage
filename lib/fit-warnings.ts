import type { FitState } from "@/lib/fit"

// Which cart lines get a fit warning: still buyable, and lib/fit.ts says "no-fit" for the active
// vehicle. With no vehicle every line is "unknown", so nothing warns. An unavailable line already
// has its own notice.
export function misfitLines<T extends { available: boolean; fit: FitState }>(lines: T[]): T[] {
  return lines.filter((line) => line.available && line.fit === "no-fit")
}
