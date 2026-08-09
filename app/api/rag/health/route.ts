import { proxyJson } from "@/lib/rag/proxy"

export function GET() {
  return proxyJson("/health")
}
