import "server-only"

const DEFAULT_RAG_SERVICE_URL = "http://127.0.0.1:8001"
const CONTROL_TIMEOUT_MS = 5_000
const RAG_OPERATION_TIMEOUT_MS = 120_000

export function ragServiceUrl(path: string) {
  const baseUrl = process.env.RAG_SERVICE_URL ?? DEFAULT_RAG_SERVICE_URL
  return new URL(path, baseUrl).toString()
}

export async function proxyJson(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  return proxyRequest(path, init, CONTROL_TIMEOUT_MS)
}

export async function proxyFormData(
  path: string,
  formData: FormData
): Promise<Response> {
  return proxyRequest(
    path,
    { method: "POST", body: formData },
    RAG_OPERATION_TIMEOUT_MS
  )
}

export async function proxyStream(
  path: string,
  body: string
): Promise<Response> {
  return proxyRequest(
    path,
    {
      method: "POST",
      body,
      headers: { "Content-Type": "application/json" },
    },
    RAG_OPERATION_TIMEOUT_MS
  )
}

async function proxyRequest(
  path: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  try {
    const upstream = await fetch(ragServiceUrl(path), {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    })
    const headers = new Headers()
    const contentType = upstream.headers.get("content-type")
    const cacheControl = upstream.headers.get("cache-control")
    if (contentType) headers.set("Content-Type", contentType)
    if (cacheControl) headers.set("Cache-Control", cacheControl)

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers,
    })
  } catch {
    return Response.json(
      {
        error: {
          code: "upstream_unavailable",
          message: "The local RAG service is not available.",
          retryable: true,
        },
      },
      { status: 503 }
    )
  }
}
