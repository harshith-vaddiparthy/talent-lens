import { proxyFormData } from "@/lib/rag/proxy"

export async function POST(
  request: Request,
  ctx: RouteContext<
    "/api/rag/conversations/[conversationId]/documents"
  >
) {
  const { conversationId } = await ctx.params
  return proxyFormData(
    `/conversations/${encodeURIComponent(conversationId)}/documents`,
    await request.formData()
  )
}
