import { proxyJson } from "@/lib/rag/proxy"

export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/rag/conversations/[conversationId]">
) {
  const { conversationId } = await ctx.params
  return proxyJson(
    `/conversations/${encodeURIComponent(conversationId)}`,
    { method: "DELETE" }
  )
}
