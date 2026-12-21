import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/account/form";
import { LoginForm } from "@/components/account/AuthForms";
import { getCustomer } from "@/lib/customer/auth";
import { safeNextPath } from "@/lib/customer/paths";

export const metadata: Metadata = { title: "Giriş Yap", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  const next = safeNextPath(searchParams.next);
  if (await getCustomer()) redirect(next);
  return (
    <AuthCard tabs={{ active: "giris", next }} title="Giriş Yap" lead="Siparişlerinizi takip etmek ve hızlıca sipariş vermek için hesabınıza giriş yapın.">
      <LoginForm next={next} notice={next === "/siparis" ? "Siparişi tamamlamak için giriş yapın veya üye olun. Sepetiniz korunur." : undefined} />
    </AuthCard>
  );
}
