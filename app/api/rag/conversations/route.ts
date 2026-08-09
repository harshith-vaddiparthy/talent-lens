import { proxyJson } from "@/lib/rag/proxy"

export async function POST(request: Request) {
  return proxyJson("/conversations", {
    method: "POST",
    body: await request.text(),
    headers: { "Content-Type": "application/json" },
  })
}
