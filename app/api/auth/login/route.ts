import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { getDb } from "@/lib/mongodb"
import { ensureSeed } from "@/lib/seed"
import { setSessionCookie, signToken } from "@/lib/auth"
import type { SessionUser } from "@/lib/types"

export async function POST(req: NextRequest) {
  try {
    await ensureSeed()
    const body = await req.json()
    const { username, password } = body ?? {}

    if (!username || !password) {
      return NextResponse.json({ error: "Identifiant et mot de passe requis." }, { status: 400 })
    }

    const db = await getDb()
    const user = await db.collection("users").findOne({ username: String(username).toLowerCase() })

    if (!user) {
      return NextResponse.json({ error: "Identifiants invalides." }, { status: 401 })
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash)
    if (!valid) {
      return NextResponse.json({ error: "Identifiants invalides." }, { status: 401 })
    }

    const session: SessionUser = {
      id: user._id.toString(),
      username: user.username,
      name: user.name,
      role: user.role,
    }

    const token = signToken(session)
    await setSessionCookie(token)

    return NextResponse.json({ user: session })
  } catch (err) {
    console.log("[v0] login error:", err)
    const message = err instanceof Error ? err.message : "Erreur serveur."
    const isConfig = /MONGODB_URI|mongodb|connexion|server selection|ECONNREFUSED|ENOTFOUND|timed out/i.test(message)
    return NextResponse.json(
      {
        error: isConfig
          ? `Connexion à la base de données impossible. ${message}`
          : "Erreur serveur. Vérifiez la connexion MongoDB.",
      },
      { status: 500 },
    )
  }
}
