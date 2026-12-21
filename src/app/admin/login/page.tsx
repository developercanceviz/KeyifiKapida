import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/server";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Giriş" };

export default async function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="flex min-h-screen items-center justify-center bg-forest-950 px-4 py-12">
      <div className="w-full max-w-sm">
        <p className="mb-6 text-center font-display text-3xl font-semibold text-cream-50">
          Keyf-i <span className="text-gold-400">Kuruyemiş</span>
        </p>
        <div className="rounded-panel bg-cream-50 p-6 shadow-card md:p-8">
          <h1 className="text-xl font-bold text-forest-900">Yönetim paneli girişi</h1>
          <p className="mt-1 text-sm text-ink-600">Yalnızca mağaza yetkilileri içindir.</p>
          <LoginForm next={searchParams.next ?? ""} />
        </div>
      </div>
    </div>
  );
}
