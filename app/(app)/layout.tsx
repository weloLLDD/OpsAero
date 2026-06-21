import { redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { ensureSeed } from "@/lib/seed"
import { AppShell } from "@/components/app-shell"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await ensureSeed()
  const session = await getSession()
  if (!session) {
    redirect("/login")
  }
  return <AppShell user={session}>{children}</AppShell>
}
