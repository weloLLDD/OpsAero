import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { AuthError, requireRole, requireSession } from "@/lib/auth"
import { validateFlight } from "@/lib/validation"
import { logAudit } from "@/lib/audit"

function handleError(err: unknown) {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status })
  }
  console.log("[v0] flights error:", err)
  return NextResponse.json({ error: "Erreur serveur." }, { status: 500 })
}

// GET /api/flights — liste avec recherche multicritère, filtres et pagination
export async function GET(req: NextRequest) {
  try {
    await requireSession()
    const db = await getDb()
    const sp = req.nextUrl.searchParams

    const page = Math.max(1, Number(sp.get("page")) || 1)
    const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 20))
    const search = sp.get("search")?.trim()
    const cie = sp.get("cie")?.trim()
    const route = sp.get("route")?.trim()
    const ac = sp.get("ac")?.trim()
    const nat = sp.get("nat")?.trim()
    const dateFrom = sp.get("dateFrom")?.trim()
    const dateTo = sp.get("dateTo")?.trim()

    const query: Record<string, unknown> = {}

    if (search) {
      const rx = { $regex: search, $options: "i" }
      query.$or = [{ flightNo: rx }, { cie: rx }, { reg: rx }, { route: rx }, { ac: rx }]
    }
    if (cie) query.cie = { $regex: `^${cie}$`, $options: "i" }
    if (route) query.route = { $regex: `^${route}$`, $options: "i" }
    if (ac) query.ac = { $regex: `^${ac}$`, $options: "i" }
    if (nat && (nat === "National" || nat === "International")) query.nat = nat
    if (dateFrom || dateTo) {
      query.dte = {}
      if (dateFrom) (query.dte as Record<string, string>).$gte = dateFrom
      if (dateTo) (query.dte as Record<string, string>).$lte = dateTo
    }

    const total = await db.collection("flights").countDocuments(query)
    const docs = await db
      .collection("flights")
      .find(query)
      .sort({ dte: -1, std: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray()

    const flights = docs.map((d) => ({ ...d, _id: d._id.toString() }))

    return NextResponse.json({
      flights,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    })
  } catch (err) {
    return handleError(err)
  }
}

// POST /api/flights — créer un vol (Admin, Superviseur, Agent)
export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["Admin", "Superviseur", "Agent"])
    const body = await req.json()
    const { data, error } = validateFlight(body)
    if (error || !data) {
      return NextResponse.json({ error: error ?? "Données invalides." }, { status: 400 })
    }

    const db = await getDb()
    const now = new Date().toISOString()
    const result = await db.collection("flights").insertOne({ ...data, createdAt: now, updatedAt: now })

    await logAudit({
      action: "Création",
      entity: "Vol",
      entityId: result.insertedId.toString(),
      summary: `Vol ${data.cie} ${data.flightNo} (${data.dte})`,
      user: session,
    })

    return NextResponse.json({ _id: result.insertedId.toString(), ...data }, { status: 201 })
  } catch (err) {
    return handleError(err)
  }
}
