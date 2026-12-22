"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCouponAction, saveCouponAction } from "@/app/admin/actions";
import { formatTry } from "@/lib/catalog/query";
import type { CouponRow } from "@/lib/orders/coupons";
import { Badge, Card, Field, Select, TextInput, Toggle, btn, confirmDanger, useToast } from "./ui";

const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fmt = (iso: string) => new Date(iso).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
const num = (v: string) => {
  const t = v.trim().replace(/\s/g, "").replace(",", ".");
  return t ? Number(t) : null;
};

function phase(c: CouponRow): { label: string; tone: "ok" | "neutral" | "warn" | "error" } {
  const now = Date.now();
  if (!c.isActive) return { label: "Kapalı", tone: "neutral" };
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return { label: "Planlandı", tone: "warn" };
  if (c.endsAt && new Date(c.endsAt).getTime() < now) return { label: "Süresi doldu", tone: "neutral" };
  if (c.usageLimit != null && c.used >= c.usageLimit) return { label: "Hakkı doldu", tone: "error" };
  return { label: "Geçerli", tone: "ok" };
}

function rules(c: CouponRow): string {
  return [
    c.minSubtotal != null && `${formatTry(c.minSubtotal)} ve üzeri`,
    c.firstOrderOnly && "yalnızca ilk sipariş",
    c.perCustomerLimit != null ? `kişi başı ${c.perCustomerLimit} kez` : "kişi başı sınırsız",
    c.usageLimit != null && `toplam ${c.usageLimit} kullanım`,
    c.endsAt && `bitiş ${fmt(c.endsAt)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function CouponsManager({ coupons }: { coupons: CouponRow[] }) {
  const [editing, setEditing] = useState<CouponRow | "new" | null>(null);
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();

  const share = async (code: string) => {
    const url = `${window.location.origin}/siparis?kupon=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("ok", "Bağlantı kopyalandı. Açan müşteride kod otomatik girilir.");
    } catch {
      toast("error", url);
    }
  };

  return (
    <div className="space-y-6">
      {editing && <CouponEditor key={editing === "new" ? "new" : editing.id} c={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      <Card
        title="İndirim kuponları"
        description="Kod sipariş sayfasındaki “Kupon kodu” alanına yazılır. İndirim yalnızca ürün tutarından düşülür; teslimat ücretine uygulanmaz."
        actions={
          !editing && (
            <button type="button" className={btn.primary} onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Yeni kupon
            </button>
          )
        }
      >
        {coupons.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-600">
            Henüz kupon yok. Örneğin ilk siparişe özel <b>HOSGELDIN</b> kodu ile %10 indirim tanımlayabilirsiniz.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {coupons.map((c) => {
              const p = phase(c);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-forest-900">
                      <span className="rounded-md bg-cream-100 px-2 py-0.5 font-mono tracking-wide">{c.code}</span>
                      {c.label} <Badge tone={p.tone}>{p.label}</Badge>
                    </p>
                    {c.description && <p className="mt-0.5 text-sm text-ink-900">{c.description}</p>}
                    <p className="mt-0.5 text-xs text-ink-600">{rules(c)}</p>
                    <p className="mt-0.5 text-xs text-ink-600">
                      {c.used} kez kullanıldı{c.discountTotal > 0 && ` · toplam indirim ${formatTry(c.discountTotal)}`}
                    </p>
                  </div>
                  <button type="button" className={btn.ghost} onClick={() => share(c.code)} aria-label={`${c.code} paylaşım bağlantısını kopyala`} title="Paylaşım bağlantısını kopyala">
                    <Copy className="h-4 w-4" />
                  </button>
                  <button type="button" className={btn.ghost} onClick={() => setEditing(c)} aria-label={`${c.code} düzenle`}>
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={`${btn.ghost} text-error`}
                    aria-label={`${c.code} sil`}
                    onClick={() =>
                      confirmDanger(`${c.code} kuponu silinsin mi? Geçmiş siparişlerdeki indirim kayıtları korunur.`) &&
                      start(async () => {
                        const r = await deleteCouponAction(c.id);
                        if (r.ok) {
                          toast("ok", "Kupon silindi.");
                          router.refresh();
                        } else toast("error", r.error);
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

function CouponEditor({ c, onDone }: { c: CouponRow | null; onDone: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [f, setF] = useState({
    code: c?.code ?? "",
    description: c?.description ?? "",
    type: (c?.type ?? "PERCENT") as "PERCENT" | "FIXED",
    value: c ? String(c.value).replace(".", ",") : "",
    minSubtotal: c?.minSubtotal != null ? String(c.minSubtotal).replace(".", ",") : "",
    maxDiscount: c?.maxDiscount != null ? String(c.maxDiscount).replace(".", ",") : "",
    startsAt: toLocal(c?.startsAt ?? null),
    endsAt: toLocal(c?.endsAt ?? null),
    usageLimit: c?.usageLimit != null ? String(c.usageLimit) : "",
    perCustomerLimit: c ? (c.perCustomerLimit != null ? String(c.perCustomerLimit) : "") : "1",
    firstOrderOnly: c?.firstOrderOnly ?? false,
    isActive: c?.isActive ?? true,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  return (
    <Card title={c ? `${c.code} düzenle` : "Yeni kupon"}>
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const value = num(f.value);
          const money = [num(f.minSubtotal), num(f.maxDiscount)];
          if (value == null || Number.isNaN(value) || money.some((m) => m != null && Number.isNaN(m))) return toast("error", "Tutarları yalnızca rakamla girin (örn. 10 veya 49,90).");
          start(async () => {
            const r = await saveCouponAction(
              {
                code: f.code,
                description: f.description,
                type: f.type,
                value,
                minSubtotal: money[0],
                maxDiscount: f.type === "PERCENT" ? money[1] : null,
                startsAt: f.startsAt ? new Date(f.startsAt).toISOString() : null,
                endsAt: f.endsAt ? new Date(f.endsAt).toISOString() : null,
                usageLimit: f.usageLimit.trim() ? Number(f.usageLimit) : null,
                perCustomerLimit: f.perCustomerLimit.trim() ? Number(f.perCustomerLimit) : null,
                firstOrderOnly: f.firstOrderOnly,
                isActive: f.isActive,
              },
              c?.id,
            );
            if (!r.ok) return toast("error", r.error);
            toast("ok", r.message ?? "Kaydedildi.");
            onDone();
            router.refresh();
          });
        }}
      >
        <Field label="Kupon kodu" hint="Harf ve rakam; müşteri büyük/küçük harf fark etmeden yazabilir.">
          {(id) => (
            <TextInput id={id} value={f.code} onChange={(e) => set("code", e.target.value.toUpperCase())} required minLength={3} maxLength={30} placeholder="HOSGELDIN" className="font-mono uppercase tracking-wide" />
          )}
        </Field>
        <Field label="Açıklama (müşteri görür)">
          {(id) => <TextInput id={id} value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={200} placeholder="İlk siparişinize özel" />}
        </Field>
        <Field label="İndirim türü">
          {(id) => (
            <Select id={id} value={f.type} onChange={(e) => set("type", e.target.value as "PERCENT" | "FIXED")}>
              <option value="PERCENT">Yüzde (%)</option>
              <option value="FIXED">Sabit tutar (₺)</option>
            </Select>
          )}
        </Field>
        <Field label={f.type === "PERCENT" ? "İndirim oranı (%)" : "İndirim tutarı (₺)"}>
          {(id) => <TextInput id={id} inputMode="decimal" value={f.value} onChange={(e) => set("value", e.target.value)} required placeholder={f.type === "PERCENT" ? "10" : "50"} />}
        </Field>
        <Field label="En az sepet tutarı (₺)" hint="Boş = alt sınır yok">
          {(id) => <TextInput id={id} inputMode="decimal" value={f.minSubtotal} onChange={(e) => set("minSubtotal", e.target.value)} />}
        </Field>
        {f.type === "PERCENT" ? (
          <Field label="En fazla indirim (₺)" hint="Boş = sınır yok">
            {(id) => <TextInput id={id} inputMode="decimal" value={f.maxDiscount} onChange={(e) => set("maxDiscount", e.target.value)} />}
          </Field>
        ) : (
          <div />
        )}
        <Field label="Başlangıç" hint="Boş = hemen geçerli">
          {(id) => <TextInput id={id} type="datetime-local" value={f.startsAt} onChange={(e) => set("startsAt", e.target.value)} />}
        </Field>
        <Field label="Bitiş" hint="Boş = süresiz">
          {(id) => <TextInput id={id} type="datetime-local" value={f.endsAt} onChange={(e) => set("endsAt", e.target.value)} />}
        </Field>
        <Field label="Toplam kullanım sınırı" hint="Tüm müşteriler için; boş = sınırsız">
          {(id) => <TextInput id={id} inputMode="numeric" value={f.usageLimit} onChange={(e) => set("usageLimit", e.target.value.replace(/\D/g, ""))} />}
        </Field>
        <Field label="Kişi başı kullanım" hint="Üyelik veya telefon numarasına göre; boş = sınırsız">
          {(id) => <TextInput id={id} inputMode="numeric" value={f.perCustomerLimit} onChange={(e) => set("perCustomerLimit", e.target.value.replace(/\D/g, ""))} />}
        </Field>
        <Toggle checked={f.firstOrderOnly} onChange={(v) => set("firstOrderOnly", v)} label="Yalnızca ilk sipariş" hint="Daha önce sipariş vermiş üye veya telefon numarası kullanamaz." />
        <Toggle checked={f.isActive} onChange={(v) => set("isActive", v)} label="Aktif" hint="Kapalıyken kod kabul edilmez." />
        <div className="flex gap-2 md:col-span-2">
          <button type="submit" className={btn.primary} disabled={pending}>
            {pending ? "Kaydediliyor…" : "Kaydet"}
          </button>
          <button type="button" className={btn.secondary} onClick={onDone}>
            Vazgeç
          </button>
        </div>
      </form>
    </Card>
  );
}
