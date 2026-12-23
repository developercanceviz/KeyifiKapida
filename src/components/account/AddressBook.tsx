"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { deleteAddressAction, saveAddressAction } from "@/app/shop-actions";
import { useSite } from "@/components/layout/SiteProvider";
import { deliveryDistricts, norm } from "@/lib/delivery/shared";
import { FormError, FormField, FormNotice, inputCls } from "./form";

export interface SavedAddress {
  id: string;
  title: string;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  neighbourhood: string;
  /** Composed one-line address (older addresses have only this) */
  line: string;
  street: string;
  buildingNo: string;
  floor: string;
  flat: string;
  directions: string;
  isDefault: boolean;
}

const EMPTY = { title: "Ev", fullName: "", phone: "", city: "Konya", district: "", neighbourhood: "", line: "", street: "", buildingNo: "", floor: "", flat: "", directions: "", isDefault: false };

export function AddressBook({ addresses, defaults }: { addresses: SavedAddress[]; defaults: { fullName: string; phone: string } }) {
  const router = useRouter();
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(addresses.length ? null : "new");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return setError(r.error ?? "Hata");
      setError(null);
      setNotice(r.message ?? null);
      after?.();
      router.refresh();
    });

  return (
    <section aria-labelledby="addr-title" className="[overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="addr-title" className="font-display text-[24px] font-extrabold text-ink-900 sm:text-[28px]">
          Adreslerim
        </h2>
        {!editing && addresses.length < 10 && (
          <button type="button" onClick={() => setEditing("new")} className="btn-secondary">
            <Plus aria-hidden="true" className="h-4 w-4" /> Yeni adres
          </button>
        )}
      </div>
      {notice && (
        <div className="mt-4">
          <FormNotice>{notice}</FormNotice>
        </div>
      )}
      {editing && (
        <AddressEditor
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? { ...EMPTY, ...defaults } : editing}
          pending={pending}
          error={error}
          onCancel={addresses.length ? () => setEditing(null) : undefined}
          onSave={(v) => run(() => saveAddressAction({ ...v, line: v.street.trim() ? "" : v.line }, editing === "new" ? undefined : editing.id), () => setEditing(null))}
        />
      )}
      <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {addresses.map((a) => (
          <li key={a.id} className="rounded-xl border border-line bg-white p-5">
            <p className="flex items-center gap-2 font-semibold text-forest-900">
              <MapPin aria-hidden="true" className="h-4 w-4 text-gold-600" /> {a.title}
              {a.isDefault && <span className="rounded-full bg-gold-200/70 px-2 py-0.5 text-xs font-bold text-forest-900">Varsayılan</span>}
            </p>
            <p className="mt-2 text-sm text-ink-900">
              {a.fullName} · {a.phone}
              <br />
              {a.neighbourhood} Mah., {a.line}
              <br />
              {a.district} / {a.city}
            </p>
            <div className="mt-3 flex flex-wrap gap-1">
              <button type="button" onClick={() => setEditing(a)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-forest-900 hover:bg-cream-100">
                <Pencil aria-hidden="true" className="h-4 w-4" /> Düzenle
              </button>
              {!a.isDefault && (
                <button type="button" disabled={pending} onClick={() => run(() => saveAddressAction({ ...a, isDefault: true }, a.id))} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-forest-900 hover:bg-cream-100">
                  <Star aria-hidden="true" className="h-4 w-4" /> Varsayılan yap
                </button>
              )}
              <button
                type="button"
                disabled={pending}
                onClick={() => window.confirm("Bu adres silinsin mi?") && run(() => deleteAddressAction(a.id))}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-error hover:bg-error/5"
              >
                <Trash2 aria-hidden="true" className="h-4 w-4" /> Sil
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AddressEditor({
  initial,
  onSave,
  onCancel,
  pending,
  error,
}: {
  initial: typeof EMPTY;
  onSave: (v: typeof EMPTY) => void;
  onCancel?: () => void;
  pending: boolean;
  error: string | null;
}) {
  const [v, setV] = useState({ ...EMPTY, ...initial });
  // İlçe / mahalle come from the shop's delivery list only.
  const site = useSite();
  const districts = useMemo(() => deliveryDistricts(site.delivery.zones), [site.delivery]);
  const dist = districts.find((x) => norm(x.district) === norm(v.district));
  const hoods = dist?.neighbourhoods ?? [];
  const hoodValue = hoods.find((n) => norm(n) === norm(v.neighbourhood)) ?? "";
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(v);
      }}
      className="mt-5 grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2"
    >
      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 text-sm font-semibold text-ink-900">Adres adı</legend>
        <div className="flex gap-2">
          {["Ev", "İş", "Diğer"].map((t) => (
            <button key={t} type="button" aria-pressed={v.title === t} onClick={() => setV((s) => ({ ...s, title: t }))} className={`min-h-[44px] flex-1 rounded-xl border font-bold ${v.title === t ? "border-forest-950 bg-forest-950 text-white" : "border-line bg-white"}`}>
              {t}
            </button>
          ))}
        </div>
      </fieldset>
      <FormField label="Alıcı ad soyad">{(id) => <input id={id} value={v.fullName} onChange={set("fullName")} autoComplete="name" required minLength={3} className={inputCls} />}</FormField>
      <FormField label="Telefon">{(id) => <input id={id} value={v.phone} onChange={set("phone")} type="tel" inputMode="tel" autoComplete="tel" required className={inputCls} />}</FormField>
      <FormField label="İl">{(id) => <input id={id} value="Konya" readOnly className={`${inputCls} bg-cream-100`} />}</FormField>
      <FormField label="İlçe">
        {(id) => (
          <select id={id} value={dist?.district ?? ""} onChange={(e) => setV((s) => ({ ...s, city: "Konya", district: e.target.value, neighbourhood: "" }))} required className={inputCls}>
            <option value="">İlçe seçin</option>
            {districts.map((x) => (
              <option key={x.district}>{x.district}</option>
            ))}
          </select>
        )}
      </FormField>
      <FormField label="Mahalle" hint="Listede yalnızca teslimat yaptığımız mahalleler var.">
        {(id, d) => (
          <select id={id} value={hoodValue} onChange={(e) => setV((s) => ({ ...s, neighbourhood: e.target.value }))} required disabled={!dist} aria-describedby={d} className={inputCls}>
            <option value="">{dist ? "Mahalle seçin" : "Önce ilçe seçin"}</option>
            {hoods.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        )}
      </FormField>
      <FormField label="Cadde / sokak" className="sm:col-span-2">{(id) => <input id={id} value={v.street} onChange={set("street")} autoComplete="address-line1" required={!v.line} className={inputCls} />}</FormField>
      <div className="grid grid-cols-3 gap-3 sm:col-span-2">
        <FormField label="Bina no">{(id) => <input id={id} value={v.buildingNo} onChange={set("buildingNo")} required={!!v.street} className={inputCls} />}</FormField>
        <FormField label="Kat">{(id) => <input id={id} value={v.floor} onChange={set("floor")} className={inputCls} />}</FormField>
        <FormField label="Daire">{(id) => <input id={id} value={v.flat} onChange={set("flat")} className={inputCls} />}</FormField>
      </div>
      <FormField label="Adres tarifi" hint="İsteğe bağlı. Örn. eczanenin üstü, mavi kapı." className="sm:col-span-2">
        {(id, d) => <input id={id} value={v.directions} onChange={set("directions")} aria-describedby={d} className={inputCls} />}
      </FormField>
      {!v.street && v.line && <p className="text-sm text-ink-600 sm:col-span-2">Kayıtlı adres: {v.line}. Cadde/sokak yazarsanız yenisiyle değiştirilir.</p>}
      <label className="flex items-center gap-3 text-sm sm:col-span-2">
        <input type="checkbox" checked={v.isDefault} onChange={(e) => setV((s) => ({ ...s, isDefault: e.target.checked }))} className="h-5 w-5 accent-forest-900" />
        Varsayılan adresim olsun
      </label>
      <div className="sm:col-span-2">
        <FormError>{error ?? undefined}</FormError>
      </div>
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Kaydediliyor…" : "Adresi Kaydet"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary">
            Vazgeç
          </button>
        )}
      </div>
    </form>
  );
}
