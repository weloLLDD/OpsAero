import type { FlightInput } from "./types"

const STR_FIELDS = [
  "dte",
  "cie",
  "flightNo",
  "ac",
  "reg",
  "sta",
  "std",
  "aa",
  "ad",
  "dl1",
  "dl2",
  "dl3",
  "dl4",
  "t1",
  "t2",
  "t3",
  "t4",
  "route",
  "observations",
] as const

const NUM_FIELDS = ["pa", "pd", "pc", "fa", "fd"] as const

export function validateFlight(body: unknown): { data?: FlightInput; error?: string } {
  if (!body || typeof body !== "object") {
    return { error: "Corps de requête invalide." }
  }
  const b = body as Record<string, unknown>

  if (!b.dte || typeof b.dte !== "string") return { error: "La date (DTE) est obligatoire." }
  if (!b.cie || typeof b.cie !== "string") return { error: "La compagnie (CIE) est obligatoire." }
  if (!b.flightNo || typeof b.flightNo !== "string") return { error: "Le numéro de vol est obligatoire." }

  const nat = b.nat === "International" ? "International" : "National"

  const data: FlightInput = {
    nat,
  } as FlightInput

  for (const f of STR_FIELDS) {
    data[f] = typeof b[f] === "string" ? (b[f] as string) : ""
  }
  for (const f of NUM_FIELDS) {
    const n = Number(b[f])
    data[f] = Number.isFinite(n) && n >= 0 ? n : 0
  }

  return { data }
}
