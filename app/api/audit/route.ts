import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { AuthError, requireRole } from "@/lib/auth"

export async function GET(req: NextRequest) {
  try {
    // Journal d'audit réservé aux Admin et Superviseurs
    await requireRole(["Admin", "Superviseur"])
    const db = await getDb()
    const sp = req.nextUrl.searchParams
    const page = Math.max(1, Number(sp.get("page")) || 1)
    const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 30))
    const action = sp.get("action")?.trim()

    const query: Record<string, unknown> = {}
    if (action && ["Création", "Modification", "Suppression"].includes(action)) {
      query.action = action
    }

    const total = await db.collection("auditLogs").countDocuments(query)
    const docs = await db
      .collection("auditLogs")
      .find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray()

    const logs = docs.map((d) => ({ ...d, _id: d._id.toString() }))

    return NextResponse.json({
      logs,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.log("[v0] audit error:", err)
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 })
  }
}
