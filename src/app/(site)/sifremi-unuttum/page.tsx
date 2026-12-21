import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/account/form";
import { ResetRequestForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Şifremi Unuttum", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Şifremi Unuttum" lead="Hesabınızın e-posta adresini girin; şifre sıfırlama bağlantısı gönderelim.">
      <ResetRequestForm />
      <p className="mt-5 text-center text-sm">
        <Link href="/giris" className="font-semibold text-forest-900 underline underline-offset-4">
          Giriş sayfasına dön
        </Link>
      </p>
    </AuthCard>
  );
}
