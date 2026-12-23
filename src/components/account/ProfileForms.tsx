"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { changePasswordAction, deleteAccountAction, updateProfileAction } from "@/app/shop-actions";
import { FormError, FormField, FormNotice, inputCls } from "./form";

function useAction() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: r.message ?? "Kaydedildi." } : { ok: false, text: r.error ?? "Hata" });
      if (r.ok) after?.();
    });
  const view = msg && (msg.ok ? <FormNotice>{msg.text}</FormNotice> : <FormError>{msg.text}</FormError>);
  return { pending, run, view };
}

export function ProfileForms({ name, email, phone }: { name: string; email: string; phone: string }) {
  const router = useRouter();
  const profile = useAction();
  const password = useAction();
  const del = useAction();
  const [p, setP] = useState({ name, phone });
  const [pw, setPw] = useState({ current: "", next: "", next2: "" });
  const [confirmText, setConfirmText] = useState("");

  return (
    <div className="space-y-6">
      <h2 className="font-display text-[24px] font-extrabold text-ink-900 sm:text-[28px]">Bilgilerim</h2>

      <form
        className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          profile.run(() => updateProfileAction(p), () => router.refresh());
        }}
      >
        <h3 className="font-bold text-forest-900 sm:col-span-2">Kişisel bilgiler</h3>
        <FormField label="Ad soyad">{(id) => <input id={id} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} required minLength={3} autoComplete="name" className={inputCls} />}</FormField>
        <FormField label="Cep telefonu">{(id) => <input id={id} value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} required type="tel" inputMode="tel" autoComplete="tel" className={inputCls} />}</FormField>
        <FormField label="E-posta" hint="E-posta adresinizi değiştirmek için mağazamızla iletişime geçin." className="sm:col-span-2">
          {(id, d) => <input id={id} value={email} disabled aria-describedby={d} className={inputCls} />}
        </FormField>
        <div className="sm:col-span-2">{profile.view}</div>
        <div className="sm:col-span-2">
          <button type="submit" disabled={profile.pending} className="btn-primary">
            {profile.pending ? "Kaydediliyor…" : "Kaydet"}
          </button>
        </div>
      </form>

      <form
        className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (pw.next !== pw.next2) return password.run(async () => ({ ok: false, error: "Yeni şifreler eşleşmiyor." }));
          password.run(() => changePasswordAction(pw.current, pw.next), () => setPw({ current: "", next: "", next2: "" }));
        }}
      >
        <h3 className="font-bold text-forest-900 sm:col-span-2">Şifre değiştir</h3>
        <FormField label="Mevcut şifre" className="sm:col-span-2">
          {(id) => <input id={id} type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required autoComplete="current-password" className={inputCls} />}
        </FormField>
        <FormField label="Yeni şifre" hint="En az 8 karakter.">
          {(id, d) => <input id={id} type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required minLength={8} autoComplete="new-password" aria-describedby={d} className={inputCls} />}
        </FormField>
        <FormField label="Yeni şifre (tekrar)">
          {(id) => <input id={id} type="password" value={pw.next2} onChange={(e) => setPw({ ...pw, next2: e.target.value })} required minLength={8} autoComplete="new-password" className={inputCls} />}
        </FormField>
        <div className="sm:col-span-2">{password.view}</div>
        <div className="sm:col-span-2">
          <button type="submit" disabled={password.pending} className="btn-primary">
            {password.pending ? "Kaydediliyor…" : "Şifreyi Değiştir"}
          </button>
        </div>
      </form>

      <form
        className="rounded-xl border border-error/30 bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          del.run(() => deleteAccountAction(confirmText), () => {
            window.location.href = "/";
          });
        }}
      >
        <h3 className="font-bold text-error">Hesabımı sil</h3>
        <p className="mt-1 text-sm text-ink-600">
          Hesabınız ve kayıtlı adresleriniz silinir. Geçmiş siparişleriniz, yasal kayıt yükümlülükleri nedeniyle mağaza kayıtlarında hesabınızdan bağımsız olarak saklanır.
        </p>
        <FormField label="Onaylamak için SİL yazın" className="mt-4 max-w-xs">
          {(id) => <input id={id} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" className={inputCls} />}
        </FormField>
        <div className="mt-3">{del.view}</div>
        <button type="submit" disabled={del.pending} className="btn mt-3 border border-error/40 text-error hover:bg-error/5">
          {del.pending ? "Siliniyor…" : "Hesabımı Kalıcı Olarak Sil"}
        </button>
      </form>
    </div>
  );
}
