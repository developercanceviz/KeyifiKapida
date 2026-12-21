import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { listApiKeys } from "@/lib/admin/services";
import { getSiteUrl } from "@/lib/site";
import { ApiKeysManager } from "@/components/admin/ApiKeysManager";
import { PageTitle } from "@/components/admin/ui";

export const metadata = { title: "MCP / Yapay Zekâ" };

export default async function McpPage() {
  const me = await requireAdmin();
  if (me.role !== "OWNER") redirect("/admin");
  const keys = await listApiKeys();
  const h = headers();
  const origin = getSiteUrl() ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  return (
    <>
      <PageTitle title="MCP / Yapay Zekâ bağlantısı" description="Claude ve diğer MCP uyumlu asistanların mağaza kataloğunu yönetmesi için erişim anahtarları." />
      <ApiKeysManager
        mcpUrl={`${origin}/api/mcp`}
        keys={keys.map((k) => ({
          id: k.id,
          name: k.name,
          prefix: k.prefix,
          scope: k.scope,
          createdBy: k.createdBy.email,
          createdAt: k.createdAt.toISOString(),
          lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
          revokedAt: k.revokedAt?.toISOString() ?? null,
        }))}
      />
    </>
  );
}
