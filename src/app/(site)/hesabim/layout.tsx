import type { Metadata } from "next";
import { AccountNav } from "@/components/account/AccountNav";
import { requireCustomer } from "@/lib/customer/auth";

export const metadata: Metadata = { title: "Hesabım", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const c = await requireCustomer();
  return (
    <div className="container-site grid gap-5 py-4 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-10 lg:py-10">
      <h1 className="sr-only">Hesabım</h1>
      <aside className="min-w-0">
        <AccountNav name={c.name.split(" ")[0]} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
