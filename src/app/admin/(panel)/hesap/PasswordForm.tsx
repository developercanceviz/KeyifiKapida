"use client";

import { useState, useTransition } from "react";
import { changeOwnPasswordAction } from "@/app/admin/actions";
import { Card, Field, TextInput, btn, useToast } from "@/components/admin/ui";

export function PasswordForm() {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [f, setF] = useState({ current: "", next: "", repeat: "" });
  return (
    <Card title="Şifre değiştir" description="Şifre değişince diğer cihazlardaki oturumlar kapanır." className="max-w-xl">
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (f.next !== f.repeat) return toast("error", "Yeni şifreler eşleşmiyor.");
          start(async () => {
            const r = await changeOwnPasswordAction(f.current, f.next);
            if (!r.ok) return toast("error", r.error);
            toast("ok", r.message ?? "Şifre değiştirildi.");
            setF({ current: "", next: "", repeat: "" });
          });
        }}
      >
        <Field label="Mevcut şifre">{(id) => <TextInput id={id} type="password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} required />}</Field>
        <Field label="Yeni şifre" hint="En az 10 karakter.">
          {(id) => <TextInput id={id} type="password" autoComplete="new-password" minLength={10} value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required />}
        </Field>
        <Field label="Yeni şifre (tekrar)">
          {(id) => <TextInput id={id} type="password" autoComplete="new-password" minLength={10} value={f.repeat} onChange={(e) => setF({ ...f, repeat: e.target.value })} required />}
        </Field>
        <div>
          <button type="submit" className={btn.primary} disabled={pending}>
            {pending ? "Kaydediliyor…" : "Şifreyi değiştir"}
          </button>
        </div>
      </form>
    </Card>
  );
}
