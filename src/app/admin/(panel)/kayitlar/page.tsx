import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { listAudit } from "@/lib/admin/services";
import { PageTitle } from "@/components/admin/ui";

export const metadata = { title: "İşlem Kaydı" };

export default async function AuditPage() {
  const me = await requireAdmin();
  if (me.role !== "OWNER") redirect("/admin");
  const rows = await listAudit(300);
  return (
    <>
      <PageTitle title="İşlem Kaydı" description="Panelden ve MCP üzerinden yapılan son 300 değişiklik." />
      <div className="overflow-x-auto rounded-panel border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-cream-100 text-xs uppercase tracking-wide text-ink-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Zaman</th>
              <th className="px-4 py-3 font-semibold">Kim</th>
              <th className="px-4 py-3 font-semibold">Kanal</th>
              <th className="px-4 py-3 font-semibold">İşlem</th>
              <th className="px-4 py-3 font-semibold">Ayrıntı</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-2.5 text-ink-600">{r.createdAt.toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}</td>
                <td className="px-4 py-2.5">{r.actor}</td>
                <td className="px-4 py-2.5">{r.via === "mcp" ? "MCP" : "Panel"}</td>
                <td className="px-4 py-2.5">
                  {r.entity} · {r.action}
                </td>
                <td className="px-4 py-2.5 text-ink-600">{r.summary}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-ink-600">
                  Henüz kayıt yok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
