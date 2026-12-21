"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, KeyRound } from "lucide-react";
import { createApiKeyAction, revokeApiKeyAction } from "@/app/admin/actions";
import { Badge, Card, Field, Select, TextInput, btn, confirmDanger, useToast } from "./ui";

interface K {
  id: string;
  name: string;
  prefix: string;
  scope: "READ" | "WRITE";
  createdBy: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export function ApiKeysManager({ keys, mcpUrl }: { keys: K[]; mcpUrl: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [scope, setScope] = useState<"READ" | "WRITE">("READ");
  const [token, setToken] = useState<string | null>(null);

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text);
    toast("ok", "Kopyalandı.");
  };

  const cmd = `claude mcp add --transport http keyfi-kuruyemis ${mcpUrl} --header "Authorization: Bearer ${token ?? "<ANAHTAR>"}"`;

  return (
    <div className="space-y-6">
      <Card title="Yeni anahtar oluştur" description="Her yapay zekâ aracı / kişi için ayrı anahtar oluşturun; gerektiğinde tek tek iptal edebilirsiniz.">
        <form
          className="grid gap-4 md:grid-cols-[1fr_220px_auto] md:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await createApiKeyAction(name, scope);
              if (!r.ok) return toast("error", r.error);
              setToken(r.data!.token);
              setName("");
              router.refresh();
            });
          }}
        >
          <Field label="Anahtar adı" hint="Örn. “Claude – Ahmet’in bilgisayarı”">
            {(id) => <TextInput id={id} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} />}
          </Field>
          <Field label="Yetki">
            {(id) => (
              <Select id={id} value={scope} onChange={(e) => setScope(e.target.value as "READ" | "WRITE")}>
                <option value="READ">Yalnızca okuma</option>
                <option value="WRITE">Okuma + düzenleme</option>
              </Select>
            )}
          </Field>
          <button type="submit" className={btn.primary} disabled={pending}>
            <KeyRound className="h-4 w-4" /> Oluştur
          </button>
        </form>

        {token && (
          <div className="mt-5 rounded-lg border border-gold-400 bg-gold-200/30 p-4" role="alert">
            <p className="font-semibold text-forest-900">Anahtar oluşturuldu — yalnızca şimdi gösteriliyor.</p>
            <p className="mt-1 text-sm text-ink-600">Güvenli bir yere kopyalayın. Bu sayfadan ayrıldıktan sonra tekrar görüntülenemez.</p>
            <div className="mt-3 flex items-center gap-2">
              <code className="min-w-0 flex-1 overflow-x-auto rounded-md bg-white px-3 py-2 text-sm">{token}</code>
              <button type="button" className={btn.secondary} onClick={() => copy(token)}>
                <Copy className="h-4 w-4" /> Kopyala
              </button>
            </div>
          </div>
        )}
      </Card>

      <Card title="Bağlantı" description="MCP (Model Context Protocol) ile Claude gibi yapay zekâ asistanları ürünleri, stok durumunu, kampanyaları ve mağaza bilgilerini sizin yerinize okuyup güncelleyebilir.">
        <dl className="grid gap-3 text-sm [&>div]:min-w-0">
          <div>
            <dt className="font-semibold">Sunucu adresi</dt>
            <dd className="mt-1 flex items-center gap-2">
              <code className="min-w-0 break-all rounded bg-cream-100 px-2 py-1">{mcpUrl}</code>
              <button type="button" className={btn.ghost} onClick={() => copy(mcpUrl)} aria-label="Adresi kopyala">
                <Copy className="h-4 w-4" />
              </button>
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Claude Code’a ekleme komutu</dt>
            <dd className="mt-1 flex items-start gap-2">
              <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre rounded bg-cream-100 px-2 py-1 text-xs">{cmd}</code>
              <button type="button" className={btn.ghost} onClick={() => copy(cmd)} aria-label="Komutu kopyala">
                <Copy className="h-4 w-4" />
              </button>
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Diğer istemciler</dt>
            <dd className="mt-1 text-ink-600">“Streamable HTTP” taşıma türünü seçin ve <code>Authorization: Bearer &lt;anahtar&gt;</code> başlığını ekleyin.</dd>
          </div>
        </dl>
      </Card>

      <Card title="Anahtarlar">
        {keys.length === 0 ? (
          <p className="text-sm text-ink-600">Henüz anahtar yok.</p>
        ) : (
          <ul className="divide-y divide-line">
            {keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-forest-900">
                    {k.name} <Badge tone={k.scope === "WRITE" ? "warn" : "neutral"}>{k.scope === "WRITE" ? "Okuma + düzenleme" : "Yalnızca okuma"}</Badge> {k.revokedAt && <Badge tone="error">İptal edildi</Badge>}
                  </p>
                  <p className="break-words text-xs text-ink-600">
                    <code>{k.prefix}…</code> · {k.createdBy} · {new Date(k.createdAt).toLocaleDateString("tr-TR")} · Son kullanım:{" "}
                    {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" }) : "—"}
                  </p>
                </div>
                {!k.revokedAt && (
                  <button
                    type="button"
                    className={btn.danger}
                    onClick={() =>
                      confirmDanger(`“${k.name}” anahtarı iptal edilsin mi? Bu anahtarı kullanan araçlar hemen erişimini kaybeder.`) &&
                      start(async () => {
                        const r = await revokeApiKeyAction(k.id);
                        if (r.ok) {
                          toast("ok", "Anahtar iptal edildi.");
                          router.refresh();
                        } else toast("error", r.error);
                      })
                    }
                  >
                    İptal et
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
