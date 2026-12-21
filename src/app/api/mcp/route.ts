import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { authenticateApiKey } from "@/lib/admin/services";
import { createMcpServer } from "@/lib/mcp/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Stateless Streamable-HTTP MCP endpoint.
 * Auth: `Authorization: Bearer kk_…` (create keys in Admin → MCP / Yapay Zekâ).
 */
async function handle(req: Request): Promise<Response> {
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : null;
  const key = await authenticateApiKey(token);
  if (!key) {
    return Response.json(
      { jsonrpc: "2.0", error: { code: -32001, message: "Geçersiz veya iptal edilmiş API anahtarı." }, id: null },
      { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="keyfi-kuruyemis"' } },
    );
  }

  const server = createMcpServer({ id: key.id, name: key.name, scope: key.scope });
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } finally {
    // Stateless: one server per request. Close after the response is produced.
    queueMicrotask(() => {
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });
  }
}

export { handle as GET, handle as POST, handle as DELETE };
