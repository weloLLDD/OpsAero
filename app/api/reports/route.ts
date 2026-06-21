import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { AuthError, requireSession } from "@/lib/auth"
import type { Flight } from "@/lib/types"

const MONTHS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"]

function hasDelay(f: Flight) {
  return [f.dl1, f.dl2, f.dl3, f.dl4].some((d) => d && d.trim() !== "" && d.trim() !== "0")
}

function topN(map: Map<string, number>, n: number) {
  return [...map.entries()]
    .filter(([k]) => k && k.trim() !== "")
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name, value]) => ({ name, value }))
}

export async function GET(req: NextRequest) {
  try {
    await requireSession()
    const db = await getDb()
    const sp = req.nextUrl.searchParams
    const year = sp.get("year")?.trim() || String(new Date().getFullYear())

    const docs = (await db
      .collection("flights")
      .find({ dte: { $regex: `^${year}` } })
      .toArray()) as unknown as Flight[]

    const monthly = MONTHS.map((m) => ({ month: m, flights: 0, pax: 0, cargo: 0, delays: 0 }))
    let national = 0
    let international = 0
    let arrivals = 0
    let departures = 0

    const byCompany = new Map<string, number>()
    const byRoute = new Map<string, number>()
    const byAircraft = new Map<string, number>()

    // Tableau croisé : compagnie (ligne) × mois (colonne) -> nombre de vols
    const matrixMap = new Map<string, number[]>()

    for (const f of docs) {
      const mIndex = Number((f.dte || "").slice(5, 7)) - 1
      if (mIndex >= 0 && mIndex < 12) {
        monthly[mIndex].flights++
        monthly[mIndex].pax += (f.pa || 0) + (f.pd || 0) + (f.pc || 0)
        monthly[mIndex].cargo += (f.fa || 0) + (f.fd || 0)
        if (hasDelay(f)) monthly[mIndex].delays++
      }
      if (f.nat === "International") international++
      else national++
      if (f.sta && f.sta.trim() !== "") arrivals++
      if (f.std && f.std.trim() !== "") departures++

      const cie = f.cie ? f.cie.toUpperCase() : ""
      if (cie) {
        byCompany.set(cie, (byCompany.get(cie) || 0) + 1)
        if (mIndex >= 0 && mIndex < 12) {
          if (!matrixMap.has(cie)) matrixMap.set(cie, new Array(12).fill(0))
          matrixMap.get(cie)![mIndex]++
        }
      }
      if (f.route) byRoute.set(f.route.toUpperCase(), (byRoute.get(f.route.toUpperCase()) || 0) + 1)
      if (f.ac) byAircraft.set(f.ac.toUpperCase(), (byAircraft.get(f.ac.toUpperCase()) || 0) + 1)
    }

    // Construire les lignes du tableau croisé avec total par ligne, triées par total décroissant
    const matrixRows = [...matrixMap.entries()]
      .map(([company, values]) => ({
        company,
        values,
        total: values.reduce((a, b) => a + b, 0),
      }))
      .sort((a, b) => b.total - a.total)

    // Totaux par colonne (mois) + total général
    const matrixColTotals = MONTHS.map((_, i) => matrixRows.reduce((sum, r) => sum + r.values[i], 0))
    const matrixGrandTotal = matrixColTotals.reduce((a, b) => a + b, 0)

    // Liste des années disponibles
    const allDates = await db.collection("flights").distinct("dte")
    const years = [...new Set(allDates.map((d: string) => String(d).slice(0, 4)).filter(Boolean))].sort().reverse()
    if (!years.includes(year)) years.unshift(year)

    return NextResponse.json({
      year,
      years,
      monthly,
      natVsIntl: [
        { name: "National", value: national },
        { name: "International", value: international },
      ],
      arrVsDep: [
        { name: "Arrivée", value: arrivals },
        { name: "Départ", value: departures },
      ],
      topCompanies: topN(byCompany, 5),
      topRoutes: topN(byRoute, 5),
      topAircraft: topN(byAircraft, 5),
      matrix: {
        months: MONTHS,
        rows: matrixRows,
        colTotals: matrixColTotals,
        grandTotal: matrixGrandTotal,
      },
    })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.log("[v0] reports error:", err)
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 })
  }
}
