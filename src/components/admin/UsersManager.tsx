"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Pencil, Plus } from "lucide-react";
import { saveUserAction } from "@/app/admin/actions";
import { Badge, Card, Field, Select, TextInput, Toggle, btn, useToast } from "./ui";

interface U {
  id: string;
  email: string;
  name: string;
  role: "OWNER" | "STAFF";
  isActive: boolean;
  lastLoginAt: string | null;
}

export function UsersManager({ users, meId }: { users: U[]; meId: string }) {
  const [editing, setEditing] = useState<U | "new" | null>(null);
  return (
    <div className="space-y-6">
      {editing && <UserEditor key={editing === "new" ? "new" : editing.id} u={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      <Card
        title="Yönetim kullanıcıları"
        description="Mağaza sahibi her şeyi yönetir. Personel ürün, kategori, kampanya, SSS, mağaza bilgileri ve medyayı düzenleyebilir; kullanıcıları ve MCP anahtarlarını göremez."
        actions={
          !editing && (
            <button type="button" className={btn.primary} onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Kullanıcı ekle
            </button>
          )
        }
      >
        <ul className="divide-y divide-line">
          {users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-forest-900">
                  {u.name || u.email} {u.id === meId && <Badge tone="gold">Siz</Badge>} <Badge tone={u.role === "OWNER" ? "ok" : "neutral"}>{u.role === "OWNER" ? "Mağaza sahibi" : "Personel"}</Badge>{" "}
                  {!u.isActive && <Badge tone="error">Pasif</Badge>}
                </p>
                <p className="text-xs text-ink-600">
                  {u.email} · Son giriş: {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" }) : "—"}
                </p>
              </div>
              <button type="button" className={btn.ghost} onClick={() => setEditing(u)} aria-label={`${u.email} düzenle`}>
                <Pencil className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function UserEditor({ u, onDone }: { u: U | null; onDone: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [f, setF] = useState({ email: u?.email ?? "", name: u?.name ?? "", role: u?.role ?? ("STAFF" as const), password: "", isActive: u?.isActive ?? true });
  return (
    <Card title={u ? "Kullanıcıyı düzenle" : "Yeni kullanıcı"}>
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveUserAction(f, u?.id);
            if (!r.ok) return toast("error", r.error);
            toast("ok", r.message ?? "Kaydedildi.");
            onDone();
            router.refresh();
          });
        }}
      >
        <Field label="E-posta">{(id) => <TextInput id={id} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />}</Field>
        <Field label="Ad">{(id) => <TextInput id={id} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} />}</Field>
        <Field label="Rol">
          {(id) => (
            <Select id={id} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as "OWNER" | "STAFF" })}>
              <option value="STAFF">Personel</option>
              <option value="OWNER">Mağaza sahibi</option>
            </Select>
          )}
        </Field>
        <Field label={u ? "Yeni şifre (değiştirmek için)" : "Şifre"} hint="En az 10 karakter. Şifre değişince kullanıcının açık oturumları kapanır.">
          {(id) => <TextInput id={id} type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} minLength={u ? undefined : 10} required={!u} />}
        </Field>
        <div className="md:col-span-2">
          <Toggle checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} label="Hesap aktif" hint="Pasif hesap giriş yapamaz; açık oturumu hemen kapanır." />
        </div>
        <div className="flex gap-2 md:col-span-2">
          <button type="submit" className={btn.primary} disabled={pending}>
            {pending ? "Kaydediliyor…" : "Kaydet"}
          </button>
          <button type="button" className={btn.secondary} onClick={onDone}>
            Vazgeç
          </button>
        </div>
      </form>
    </Card>
  );
}
