export async function fetcher<T = any>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const err = new Error(body.error || "Une erreur est survenue") as Error & { status?: number }
    err.status = res.status
    throw err
  }
  return res.json()
}

export async function apiSend<T = any>(
  url: string,
  method: "POST" | "PUT" | "DELETE",
  body?: unknown,
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || "Une erreur est survenue") as Error & {
      status?: number
      fields?: Record<string, string>
    }
    err.status = res.status
    err.fields = data.fields
    throw err
  }
  return data
}
