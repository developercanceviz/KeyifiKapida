import { requireAdmin } from "@/lib/auth/server";
import { PageTitle } from "@/components/admin/ui";
import { PasswordForm } from "./PasswordForm";

export const metadata = { title: "Hesabım" };

export default async function AccountPage() {
  const me = await requireAdmin();
  return (
    <>
      <PageTitle title="Hesabım" description={`${me.email} · ${me.role === "OWNER" ? "Mağaza sahibi" : "Personel"}`} />
      <PasswordForm />
    </>
  );
}
