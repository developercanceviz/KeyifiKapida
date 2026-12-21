"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormState } from "react-dom";
import { Eye, EyeOff } from "lucide-react";
import { customerLoginAction, registerAction, requestResetAction, resetPasswordAction } from "@/app/shop-actions";
import { FormError, FormField, FormNotice, SubmitButton, inputCls } from "./form";

function PasswordInput({ id, name, autoComplete, describedBy, minLength }: { id: string; name: string; autoComplete: string; describedBy?: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} name={name} type={show ? "text" : "password"} autoComplete={autoComplete} required minLength={minLength} aria-describedby={describedBy} className={`${inputCls} pr-12`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Şifreyi gizle" : "Şifreyi göster"}
        aria-pressed={show}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-ink-600 hover:text-forest-900"
      >
        {show ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
      </button>
    </div>
  );
}

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action] = useFormState(customerLoginAction, {} as { error?: string });
  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      {notice && <FormNotice>{notice}</FormNotice>}
      <input type="hidden" name="next" value={next} />
      <FormField label="E-posta">{(id) => <input id={id} name="email" type="email" autoComplete="email" required className={inputCls} />}</FormField>
      <FormField label="Şifre">{(id) => <PasswordInput id={id} name="password" autoComplete="current-password" />}</FormField>
      <div className="-mt-1 text-right">
        <Link href="/sifremi-unuttum" className="text-sm font-medium text-forest-900 underline underline-offset-4">
          Şifremi unuttum
        </Link>
      </div>
      <FormError>{state?.error}</FormError>
      <SubmitButton pendingText="Giriş yapılıyor…">Giriş Yap</SubmitButton>
      <p className="text-center text-sm text-ink-600">
        Hesabınız yok mu?{" "}
        <Link href={`/kayit${next !== "/hesabim" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-forest-900 underline underline-offset-4">
          Üye olun
        </Link>
      </p>
      {next === "/siparis" && (
        <Link href="/siparis" className="btn-secondary min-h-[48px] w-full">
          Üye olmadan devam et
        </Link>
      )}
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action] = useFormState(registerAction, {} as { error?: string });
  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <FormField label="Ad soyad">{(id) => <input id={id} name="name" autoComplete="name" required minLength={3} maxLength={80} className={inputCls} />}</FormField>
      <FormField label="E-posta">{(id) => <input id={id} name="email" type="email" autoComplete="email" required className={inputCls} />}</FormField>
      <FormField label="Cep telefonu" hint="Siparişinizi teyit etmek için sizi bu numaradan arayabiliriz.">
        {(id, d) => <input id={id} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="05xx xxx xx xx" required aria-describedby={d} className={inputCls} />}
      </FormField>
      <FormField label="Şifre" hint="En az 8 karakter.">
        {(id, d) => <PasswordInput id={id} name="password" autoComplete="new-password" describedBy={d} minLength={8} />}
      </FormField>
      <label className="flex items-start gap-3 text-sm text-ink-900">
        <input type="checkbox" name="terms" required className="mt-0.5 h-5 w-5 shrink-0 accent-forest-900" />
        <span>
          <Link href="/yasal/uyelik-sozlesmesi" target="_blank" className="font-semibold text-forest-900 underline underline-offset-4">
            Üyelik Sözleşmesi
          </Link>
          ’ni okudum, kabul ediyorum.
        </span>
      </label>
      <label className="flex items-start gap-3 text-sm text-ink-900">
        <input type="checkbox" name="kvkk" required className="mt-0.5 h-5 w-5 shrink-0 accent-forest-900" />
        <span>
          Kişisel verilerimin üyelik ve sipariş işlemleri için işlenmesine ilişkin{" "}
          <Link href="/yasal/kvkk-aydinlatma-metni" target="_blank" className="font-semibold text-forest-900 underline underline-offset-4">
            KVKK Aydınlatma Metni
          </Link>
          ’ni okudum.
        </span>
      </label>
      <FormError>{state?.error}</FormError>
      <SubmitButton pendingText="Hesap oluşturuluyor…">Üye Ol</SubmitButton>
      <p className="text-center text-sm text-ink-600">
        Zaten üye misiniz?{" "}
        <Link href={`/giris${next !== "/hesabim" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-forest-900 underline underline-offset-4">
          Giriş yapın
        </Link>
      </p>
    </form>
  );
}

export function ResetRequestForm() {
  const [state, action] = useFormState(requestResetAction, {} as { done?: boolean; error?: string });
  if (state?.done) {
    return (
      <div className="mt-6">
        <FormNotice>Bu e-posta adresiyle bir hesap varsa, şifre sıfırlama bağlantısı gönderildi. Gelen kutunuzu (ve istenmeyen klasörünü) kontrol edin.</FormNotice>
      </div>
    );
  }
  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <FormField label="E-posta">{(id) => <input id={id} name="email" type="email" autoComplete="email" required className={inputCls} />}</FormField>
      <FormError>{state?.error}</FormError>
      <SubmitButton pendingText="Gönderiliyor…">Sıfırlama Bağlantısı Gönder</SubmitButton>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useFormState(resetPasswordAction, {} as { error?: string });
  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <FormField label="Yeni şifre" hint="En az 8 karakter.">
        {(id, d) => <PasswordInput id={id} name="password" autoComplete="new-password" describedBy={d} minLength={8} />}
      </FormField>
      <FormField label="Yeni şifre (tekrar)">{(id) => <PasswordInput id={id} name="password2" autoComplete="new-password" minLength={8} />}</FormField>
      <FormError>{state?.error}</FormError>
      <SubmitButton pendingText="Kaydediliyor…">Şifreyi Kaydet</SubmitButton>
    </form>
  );
}
