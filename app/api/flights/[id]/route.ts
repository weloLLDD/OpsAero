import { type NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/mongodb"
import { AuthError, requireRole, requireSession } from "@/lib/auth"
import { validateFlight } from "@/lib/validation"
import { logAudit } from "@/lib/audit"

function handleError(err: unknown) {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status })
  }
  console.log("[v0] flight item error:", err)
  return NextResponse.json({ error: "Erreur serveur." }, { status: 500 })
}

function toObjectId(id: string) {
  if (!ObjectId.isValid(id)) return null
  return new ObjectId(id)
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSession()
    const { id } = await params
    const oid = toObjectId(id)
    if (!oid) return NextResponse.json({ error: "Identifiant invalide." }, { status: 400 })

    const db = await getDb()
    const doc = await db.collection("flights").findOne({ _id: oid })
    if (!doc) return NextResponse.json({ error: "Vol introuvable." }, { status: 404 })

    return NextResponse.json({ ...doc, _id: doc._id.toString() })
  } catch (err) {
    return handleError(err)
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole(["Admin", "Superviseur", "Agent"])
    const { id } = await params
    const oid = toObjectId(id)
    if (!oid) return NextResponse.json({ error: "Identifiant invalide." }, { status: 400 })

    const body = await req.json()
    const { data, error } = validateFlight(body)
    if (error || !data) {
      return NextResponse.json({ error: error ?? "Données invalides." }, { status: 400 })
    }

    const db = await getDb()
    const result = await db
      .collection("flights")
      .updateOne({ _id: oid }, { $set: { ...data, updatedAt: new Date().toISOString() } })

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Vol introuvable." }, { status: 404 })
    }

    await logAudit({
      action: "Modification",
      entity: "Vol",
      entityId: id,
      summary: `Vol ${data.cie} ${data.flightNo} (${data.dte})`,
      user: session,
    })

    return NextResponse.json({ _id: id, ...data })
  } catch (err) {
    return handleError(err)
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // Suppression réservée aux Admin et Superviseurs
    const session = await requireRole(["Admin", "Superviseur"])
    const { id } = await params
    const oid = toObjectId(id)
    if (!oid) return NextResponse.json({ error: "Identifiant invalide." }, { status: 400 })

    const db = await getDb()
    const doc = await db.collection("flights").findOne({ _id: oid })
    if (!doc) return NextResponse.json({ error: "Vol introuvable." }, { status: 404 })

    await db.collection("flights").deleteOne({ _id: oid })

    await logAudit({
      action: "Suppression",
      entity: "Vol",
      entityId: id,
      summary: `Vol ${doc.cie} ${doc.flightNo} (${doc.dte})`,
      user: session,
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    return handleError(err)
  }
}
