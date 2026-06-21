import "server-only"
import { getDb } from "./mongodb"
import type { AuditAction, SessionUser } from "./types"

export async function logAudit(params: {
  action: AuditAction
  entity: string
  entityId: string
  summary: string
  user: SessionUser
}) {
  const db = await getDb()
  await db.collection("auditLogs").insertOne({
    action: params.action,
    entity: params.entity,
    entityId: params.entityId,
    summary: params.summary,
    userId: params.user.id,
    username: params.user.username,
    createdAt: new Date().toISOString(),
  })
}
