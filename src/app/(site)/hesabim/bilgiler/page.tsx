import { ProfileForms } from "@/components/account/ProfileForms";
import { formatPhone, requireCustomer } from "@/lib/customer/auth";

export const metadata = { title: "Bilgilerim" };

export default async function ProfilePage() {
  const c = await requireCustomer("/hesabim/bilgiler");
  return <ProfileForms name={c.name} email={c.email} phone={formatPhone(c.phone)} />;
}
