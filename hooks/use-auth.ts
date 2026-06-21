"use client"

import useSWR from "swr"
import { fetcher } from "@/lib/api"
import type { SessionUser, Role } from "@/lib/types"

export function useAuth() {
  const { data, error, isLoading, mutate } = useSWR<{ user: SessionUser | null }>("/api/auth/me", fetcher, {
    shouldRetryOnError: false,
  })

  return {
    user: data?.user ?? null,
    isLoading,
    isError: !!error,
    mutate,
  }
}

export const ROLE_LABELS: Record<Role, string> = {
  Admin: "Administrateur",
  Superviseur: "Superviseur",
  Agent: "Agent d'exploitation",
}
