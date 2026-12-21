import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/account/form";
import { ResetForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Yeni Şifre", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default function ResetPasswordPage({ searchParams }: { searchParams: { token?: string } }) {
  const token = searchParams.token ?? "";
  return (
    <AuthCard title="Yeni Şifre Belirleyin">
      {token ? (
        <ResetForm token={token} />
      ) : (
        <p className="mt-4 text-ink-600">
          Bağlantı eksik.{" "}
          <Link href="/sifremi-unuttum" className="font-semibold text-forest-900 underline underline-offset-4">
            Yeni bir sıfırlama bağlantısı isteyin
          </Link>
          .
        </p>
      )}
    </AuthCard>
  );
}
