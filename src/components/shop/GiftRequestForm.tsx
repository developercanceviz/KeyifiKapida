"use client";

import { useState } from "react";
import { inputCls } from "@/components/account/form";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { whatsappUrl } from "@/lib/whatsapp";

const OCCASIONS = ["Bayram", "Kurumsal / firma hediyesi", "Yılbaşı", "İsteme / söz / nişan", "Düğün / nikâh şekeri", "Diğer"];
const field = `${inputCls} mt-1.5 font-normal`;

/** Bulk / corporate gift request: composes a WhatsApp message (nothing is stored on the site). */
export function GiftRequestForm({ whatsappNumber }: { whatsappNumber: string }) {
  const [f, setF] = useState({ name: "", company: "", occasion: OCCASIONS[0], quantity: "", budget: "", date: "", note: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  const ready = f.name.trim().length >= 3 && f.quantity.trim() !== "";

  const message = [
    "Merhaba, toplu / hediye siparişi hakkında bilgi almak istiyorum.",
    `Ad soyad: ${f.name.trim()}`,
    f.company.trim() && `Firma: ${f.company.trim()}`,
    `Vesile: ${f.occasion}`,
    `Adet: ${f.quantity.trim()}`,
    f.budget.trim() && `Kişi başı bütçe: ${f.budget.trim()}`,
    f.date && `İstenen tarih: ${new Date(`${f.date}T12:00:00`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}`,
    f.note.trim() && `Not: ${f.note.trim()}`,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) window.open(whatsappUrl(whatsappNumber, message), "_blank", "noopener,noreferrer");
      }}
      className="grid grid-cols-1 gap-3 rounded-card border border-line bg-white p-5 sm:grid-cols-2 sm:p-6"
    >
      <label className="text-sm font-semibold text-ink-900">
        Ad soyad
        <input value={f.name} onChange={set("name")} autoComplete="name" required className={field} />
      </label>
      <label className="text-sm font-semibold text-ink-900">
        Firma <span className="font-normal text-ink-600">(isteğe bağlı)</span>
        <input value={f.company} onChange={set("company")} autoComplete="organization" className={field} />
      </label>
      <label className="text-sm font-semibold text-ink-900">
        Vesile
        <select value={f.occasion} onChange={set("occasion")} className={field}>
          {OCCASIONS.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      <label className="text-sm font-semibold text-ink-900">
        Yaklaşık adet
        <input value={f.quantity} onChange={set("quantity")} inputMode="numeric" placeholder="Örn. 50 paket" required className={field} />
      </label>
      <label className="text-sm font-semibold text-ink-900">
        Kişi başı bütçe <span className="font-normal text-ink-600">(isteğe bağlı)</span>
        <input value={f.budget} onChange={set("budget")} placeholder="Örn. 300 ₺" className={field} />
      </label>
      <label className="text-sm font-semibold text-ink-900">
        İstenen tarih <span className="font-normal text-ink-600">(isteğe bağlı)</span>
        <input value={f.date} onChange={set("date")} type="date" className={field} />
      </label>
      <label className="text-sm font-semibold text-ink-900 sm:col-span-2">
        Not <span className="font-normal text-ink-600">(isteğe bağlı)</span>
        <textarea value={f.note} onChange={set("note")} rows={3} maxLength={500} placeholder="Ürün tercihi, logo/kart isteği, teslimat yeri…" className={field} />
      </label>
      <button type="submit" disabled={!ready} className="btn-primary min-h-[50px] sm:col-span-2">
        <WhatsAppIcon className="h-5 w-5" /> WhatsApp’tan Teklif İste
      </button>
      {!ready && <p className="text-center text-xs text-ink-600 sm:col-span-2">Ad soyad ve adet yazınca gönderebilirsiniz.</p>}
    </form>
  );
}
