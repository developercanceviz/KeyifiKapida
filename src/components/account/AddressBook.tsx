"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { deleteAddressAction, saveAddressAction } from "@/app/shop-actions";
import type { SavedAddress } from "@/components/cart/CheckoutForm";
import { FormError, FormField, FormNotice, inputCls } from "./form";

const EMPTY = { title: "Ev", fullName: "", phone: "", city: "Konya", district: "", neighbourhood: "", line: "", isDefault: false };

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
    <section aria-labelledby="addr-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="addr-title" className="font-display text-[28px] text-forest-900">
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
          onSave={(v) => run(() => saveAddressAction(v, editing === "new" ? undefined : editing.id), () => setEditing(null))}
        />
      )}
      <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {addresses.map((a) => (
          <li key={a.id} className="rounded-card border border-line bg-white p-5">
            <p className="flex items-center gap-2 font-semibold text-forest-900">
              <MapPin aria-hidden="true" className="h-4 w-4 text-gold-600" /> {a.title}
              {a.isDefault && <span className="rounded-full bg-gold-200/70 px-2 py-0.5 text-xs font-bold text-forest-900">Varsayılan</span>}
            </p>
            <p className="mt-2 text-sm text-ink-900">
              {a.fullName} · {a.phone}
              <br />
              {a.neighbourhood}, {a.line}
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
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(v);
      }}
      className="mt-5 grid gap-4 rounded-card border border-line bg-white p-5 sm:grid-cols-2"
    >
      <FormField label="Adres başlığı" hint="Örn. Ev, İş">{(id, d) => <input id={id} value={v.title} onChange={set("title")} required maxLength={30} aria-describedby={d} className={inputCls} />}</FormField>
      <FormField label="Alıcı ad soyad">{(id) => <input id={id} value={v.fullName} onChange={set("fullName")} autoComplete="name" required minLength={3} className={inputCls} />}</FormField>
      <FormField label="Telefon">{(id) => <input id={id} value={v.phone} onChange={set("phone")} type="tel" inputMode="tel" autoComplete="tel" required className={inputCls} />}</FormField>
      <FormField label="İl">{(id) => <input id={id} value={v.city} onChange={set("city")} autoComplete="address-level1" required className={inputCls} />}</FormField>
      <FormField label="İlçe">{(id) => <input id={id} value={v.district} onChange={set("district")} autoComplete="address-level2" required className={inputCls} />}</FormField>
      <FormField label="Mahalle">{(id) => <input id={id} value={v.neighbourhood} onChange={set("neighbourhood")} required className={inputCls} />}</FormField>
      <FormField label="Açık adres" className="sm:col-span-2">
        {(id) => <textarea id={id} value={v.line} onChange={set("line")} autoComplete="street-address" required minLength={5} rows={3} className={inputCls} />}
      </FormField>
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
