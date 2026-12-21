"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { KeyRound, Search } from "lucide-react";
import { setCustomerActiveAction, setCustomerPasswordAction } from "@/app/admin/actions";
import { Badge, btn, useToast } from "./ui";

interface Row {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  orders: number;
  lastOrderAt: string | null;
  createdAt: string;
}

const d = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { dateStyle: "medium", timeZone: "Europe/Istanbul" });

function tempPassword() {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => a[b % a.length]).join("");
}

export function CustomersManager({ customers, q, isOwner }: { customers: Row[]; q: string; isOwner: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [shownPw, setShownPw] = useState<{ id: string; pw: string } | null>(null);

  return (
    <>
      <form className="mb-4 flex gap-2" role="search">
        <label htmlFor="cust-q" className="sr-only">
          Müşteri ara
        </label>
        <div className="relative flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-600" />
          <input id="cust-q" name="q" defaultValue={q} placeholder="Ad, e-posta veya telefon" className="w-full rounded-lg border border-line bg-white py-2.5 pl-9 pr-3 text-[15px] focus:border-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-800/20" />
        </div>
        <button type="submit" className={btn.primary}>
          Ara
        </button>
      </form>

      <p className="mb-2 text-sm text-ink-600">{customers.length} müşteri</p>
      {customers.length === 0 ? (
        <div className="rounded-panel border border-line bg-white p-10 text-center text-ink-600">Henüz üye müşteri yok.</div>
      ) : (
        <ul className="divide-y divide-line rounded-panel border border-line bg-white">
          {customers.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-forest-900">
                  {c.name} {!c.isActive && <Badge tone="error">Kapalı</Badge>}
                </p>
                <p className="truncate text-sm text-ink-900">
                  {c.email} · <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="underline-offset-4 hover:underline">{c.phone}</a>
                </p>
                <p className="text-xs text-ink-600">
                  Üyelik {d(c.createdAt)} ·{" "}
                  <Link href={`/admin/siparisler?durum=all&q=${encodeURIComponent(c.email)}`} className="font-semibold text-forest-900 underline-offset-4 hover:underline">
                    {c.orders} sipariş
                  </Link>
                  {c.lastOrderAt && ` · son ${d(c.lastOrderAt)}`}
                </p>
                {shownPw?.id === c.id && (
                  <p className="mt-2 rounded-lg bg-gold-200/50 px-3 py-2 text-sm">
                    Geçici şifre: <code className="font-bold">{shownPw.pw}</code> — müşteriye güvenli şekilde iletin; giriş yaptıktan sonra değiştirmesini isteyin.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {isOwner && (
                  <button
                    type="button"
                    disabled={pending}
                    className={btn.ghost}
                    onClick={() => {
                      if (!window.confirm(`${c.email} için yeni geçici şifre oluşturulsun mu? Müşterinin açık oturumları kapanır.`)) return;
                      const pw = tempPassword();
                      start(async () => {
                        const r = await setCustomerPasswordAction(c.id, pw);
                        if (!r.ok) return toast("error", r.error);
                        setShownPw({ id: c.id, pw });
                        toast("ok", r.message ?? "Kaydedildi.");
                      });
                    }}
                  >
                    <KeyRound className="h-4 w-4" /> Geçici şifre
                  </button>
                )}
                <button
                  type="button"
                  disabled={pending}
                  className={c.isActive ? `${btn.ghost} text-error` : btn.ghost}
                  onClick={() =>
                    (c.isActive ? window.confirm(`${c.name} hesabı kapatılsın mı? Müşteri giriş yapamaz.`) : true) &&
                    start(async () => {
                      const r = await setCustomerActiveAction(c.id, !c.isActive);
                      toast(r.ok ? "ok" : "error", r.ok ? r.message ?? "" : r.error);
                      router.refresh();
                    })
                  }
                >
                  {c.isActive ? "Hesabı kapat" : "Hesabı aç"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
