import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/account/form";
import { RegisterForm } from "@/components/account/AuthForms";
import { getCustomer } from "@/lib/customer/auth";
import { safeNextPath } from "@/lib/customer/paths";

export const metadata: Metadata = { title: "Üye Ol", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: { next?: string } }) {
  const next = safeNextPath(searchParams.next);
  if (await getCustomer()) redirect(next);
  return (
    <AuthCard tabs={{ active: "kayit", next }} title="Üye Ol" lead="Üyelikle siparişlerinizi takip edebilir, adreslerinizi kaydedebilirsiniz.">
      <RegisterForm next={next} />
    </AuthCard>
  );
}
