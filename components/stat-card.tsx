import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "primary",
}: {
  label: string
  value: string | number
  hint?: string
  icon: React.ComponentType<{ className?: string }>
  accent?: "primary" | "chart-2" | "chart-3" | "chart-4" | "destructive"
}) {
  const accentMap: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    "chart-2": "bg-[var(--chart-2)]/15 text-[var(--chart-2)]",
    "chart-3": "bg-[var(--chart-3)]/15 text-[var(--chart-3)]",
    "chart-4": "bg-[var(--chart-4)]/15 text-[var(--chart-4)]",
    destructive: "bg-destructive/10 text-destructive",
  }

  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", accentMap[accent])}>
          <Icon className="size-6" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
          {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  )
}
