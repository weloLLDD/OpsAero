"use client"

import { useState } from "react"
import useSWR from "swr"
import { ChevronLeft, ChevronRight, ScrollText, PlusCircle, PencilLine, Trash } from "lucide-react"
import { fetcher } from "@/lib/api"
import type { AuditLog } from "@/lib/types"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface AuditResponse {
  logs: AuditLog[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

const ACTION_META: Record<string, { icon: React.ComponentType<{ className?: string }>; variant: "default" | "secondary" | "destructive" }> = {
  Création: { icon: PlusCircle, variant: "secondary" },
  Modification: { icon: PencilLine, variant: "default" },
  Suppression: { icon: Trash, variant: "destructive" },
}

function initials(name: string) {
  return name.slice(0, 2).toUpperCase()
}

export default function AuditPage() {
  const [action, setAction] = useState("all")
  const [page, setPage] = useState(1)

  const qs = new URLSearchParams({ page: String(page), limit: "20" })
  if (action !== "all") qs.set("action", action)

  const { data, isLoading } = useSWR<AuditResponse>(`/api/audit?${qs.toString()}`, fetcher)
  const logs = data?.logs ?? []
  const pagination = data?.pagination

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Journal d&apos;audit</h1>
          <p className="text-sm text-muted-foreground">
            Historique des créations, modifications et suppressions de vols.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">Type d&apos;action</Label>
          <Select
            value={action}
            onValueChange={(v) => {
              if (!v) return
              setAction(v)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              <SelectItem value="Création">Création</SelectItem>
              <SelectItem value="Modification">Modification</SelectItem>
              <SelectItem value="Suppression">Suppression</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex flex-col gap-3 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-lg" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
              <ScrollText className="size-8" />
              <p>Aucune entrée d&apos;audit.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {logs.map((log) => {
                const meta = ACTION_META[log.action] ?? ACTION_META["Modification"]
                const Icon = meta.icon
                return (
                  <li key={log._id} className="flex items-center gap-4 p-4">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.variant}>{log.action}</Badge>
                        <span className="text-sm font-medium">{log.summary}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {log.entity} · {new Date(log.createdAt).toLocaleString("fr-FR")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Avatar className="size-7">
                        <AvatarFallback className="bg-primary/10 text-xs text-primary">
                          {initials(log.username)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="hidden text-sm text-muted-foreground sm:block">{log.username}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {pagination && pagination.total > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {pagination.total} entrée(s) — page {pagination.page} / {pagination.totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              <ChevronLeft className="size-4" />
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Suivant
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
