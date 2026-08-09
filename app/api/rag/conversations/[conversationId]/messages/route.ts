import { proxyStream } from "@/lib/rag/proxy"

export async function POST(
  request: Request,
  ctx: RouteContext<
    "/api/rag/conversations/[conversationId]/messages"
  >
) {
  const { conversationId } = await ctx.params
  return proxyStream(
    `/conversations/${encodeURIComponent(conversationId)}/messages`,
    await request.text()
  )
}
