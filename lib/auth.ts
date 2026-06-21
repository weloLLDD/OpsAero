import "server-only"
import jwt from "jsonwebtoken"
import { cookies } from "next/headers"
import type { SessionUser } from "./types"

const JWT_SECRET = process.env.JWT_SECRET
const COOKIE_NAME = "airport_session"
const MAX_AGE = 60 * 60 * 24 * 7 // 7 jours

if (!JWT_SECRET) {
  throw new Error('La variable d\'environnement "JWT_SECRET" est manquante.')
}

export function signToken(user: SessionUser): string {
  return jwt.sign(user, JWT_SECRET as string, { expiresIn: MAX_AGE })
}

export function verifyToken(token: string): SessionUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET as string) as SessionUser & {
      iat?: number
      exp?: number
    }
    return {
      id: decoded.id,
      username: decoded.username,
      name: decoded.name,
      role: decoded.role,
    }
  } catch {
    return null
  }
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  })
}

export async function clearSessionCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null
  return verifyToken(token)
}

/** Renvoie la session ou lève une erreur 401. À utiliser dans les routes API. */
export async function requireSession(): Promise<SessionUser> {
  const session = await getSession()
  if (!session) {
    throw new AuthError("Non authentifié", 401)
  }
  return session
}

export async function requireRole(roles: SessionUser["role"][]): Promise<SessionUser> {
  const session = await requireSession()
  if (!roles.includes(session.role)) {
    throw new AuthError("Accès refusé", 403)
  }
  return session
}

export class AuthError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}
