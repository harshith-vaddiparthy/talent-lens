import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

const routeFiles = [
  "app/api/rag/health/route.ts",
  "app/api/rag/conversations/route.ts",
  "app/api/rag/conversations/[conversationId]/documents/route.ts",
  "app/api/rag/conversations/[conversationId]/messages/route.ts",
  "app/api/rag/conversations/[conversationId]/route.ts",
]

async function read(path) {
  return readFile(new URL(`../${path}`, import.meta.url), "utf8")
}

test("all same-origin RAG proxy routes exist", async () => {
  const routes = await Promise.all(routeFiles.map(read))

  assert.equal(routes.length, 5)
  assert.ok(routes.every((source) => source.length > 0))
})

test("dynamic handlers await typed RouteContext params", async () => {
  const dynamicRoutes = await Promise.all(routeFiles.slice(2).map(read))

  for (const source of dynamicRoutes) {
    assert.match(source, /RouteContext</)
    assert.match(source, /await ctx\.params/)
  }
})

test("the service URL is confined to server proxy code", async () => {
  const proxy = await read("lib/rag/proxy.ts")
  const contracts = await read("lib/rag/contracts.ts")

  assert.match(proxy, /RAG_SERVICE_URL/)
  assert.doesNotMatch(contracts, /RAG_SERVICE_URL/)
  assert.doesNotMatch(proxy, /NEXT_PUBLIC_/)
})

test("message proxy passes through the upstream stream body", async () => {
  const proxy = await read("lib/rag/proxy.ts")
  const route = await read(
    "app/api/rag/conversations/[conversationId]/messages/route.ts"
  )

  assert.match(route, /proxyStream/)
  assert.match(proxy, /upstream\.body/)
  assert.doesNotMatch(proxy, /await upstream\.text\(\)/)
})

test("upload proxy forwards FormData without overriding its boundary", async () => {
  const proxy = await read("lib/rag/proxy.ts")
  const route = await read(
    "app/api/rag/conversations/[conversationId]/documents/route.ts"
  )

  assert.match(route, /await request\.formData\(\)/)
  assert.match(route, /proxyFormData/)
  assert.doesNotMatch(proxy, /multipart\/form-data/)
})
