import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { AuthError, requireSession } from "@/lib/auth"
import type { Flight } from "@/lib/types"

function hasDelay(f: Flight) {
  return [f.dl1, f.dl2, f.dl3, f.dl4].some((d) => d && d.trim() !== "" && d.trim() !== "0")
}

export async function GET(req: NextRequest) {
  try {
    await requireSession()
    const db = await getDb()
    const sp = req.nextUrl.searchParams
    const dateFrom = sp.get("dateFrom")?.trim()
    const dateTo = sp.get("dateTo")?.trim()

    const query: Record<string, unknown> = {}
    if (dateFrom || dateTo) {
      query.dte = {}
      if (dateFrom) (query.dte as Record<string, string>).$gte = dateFrom
      if (dateTo) (query.dte as Record<string, string>).$lte = dateTo
    }

    const docs = (await db.collection("flights").find(query).toArray()) as unknown as Flight[]

    const companies = new Set<string>()
    let arrivals = 0
    let departures = 0
    let totalPax = 0
    let totalCargo = 0
    let national = 0
    let international = 0
    let delays = 0

    for (const f of docs) {
      if (f.cie) companies.add(f.cie.toUpperCase())
      if (f.sta && f.sta.trim() !== "") arrivals++
      if (f.std && f.std.trim() !== "") departures++
      totalPax += (f.pa || 0) + (f.pd || 0) + (f.pc || 0)
      totalCargo += (f.fa || 0) + (f.fd || 0)
      if (f.nat === "International") international++
      else national++
      if (hasDelay(f)) delays++
    }

    const totalFlights = docs.length
    const punctualityRate = totalFlights > 0 ? Math.round(((totalFlights - delays) / totalFlights) * 1000) / 10 : 100

    return NextResponse.json({
      totalFlights,
      arrivals,
      departures,
      totalPax,
      totalCargo,
      companies: companies.size,
      national,
      international,
      punctualityRate,
      delays,
    })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.log("[v0] dashboard error:", err)
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 })
  }
}
