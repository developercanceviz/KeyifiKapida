"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Clock, MapPin, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { deleteSlotAction, deleteZoneAction, saveScheduleAction, saveSlotAction, saveZoneAction } from "@/app/admin/actions";
import { WEEKDAYS, WEEKDAYS_SHORT, type ZoneArea } from "@/lib/delivery/shared";
import { formatTry } from "@/lib/catalog/query";
import { Badge, Card, Field, TextArea, TextInput, Toggle, btn, confirmDanger, useToast } from "./ui";

export interface ZoneRow {
  id: string;
  name: string;
  fee: number;
  minOrderAmount: number | null;
  freeDeliveryThreshold: number | null;
  areas: ZoneArea[];
  isActive: boolean;
  sortOrder: number;
}
export interface SlotRow {
  id: string;
  startTime: string;
  endTime: string;
  capacity: number | null;
  weekdays: number[];
  isActive: boolean;
}
export interface Schedule {
  slotCutoffMinutes: number;
  bookingDaysAhead: number;
  closedDates: string[];
}

/** "45,50" → 45.5; "" → null; junk → NaN */
const toMoney = (v: string): number | null => {
  const t = v.trim().replace(/\s/g, "").replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};

/** Konya's 31 districts (ilçe). */
export const KONYA_DISTRICTS = [
  "Ahırlı", "Akören", "Akşehir", "Altınekin", "Beyşehir", "Bozkır", "Cihanbeyli", "Çeltik", "Çumra", "Derbent", "Derebucak",
  "Doğanhisar", "Emirgazi", "Ereğli", "Güneysınır", "Hadim", "Halkapınar", "Hüyük", "Ilgın", "Kadınhanı", "Karapınar",
  "Karatay", "Kulu", "Meram", "Sarayönü", "Selçuklu", "Seydişehir", "Taşkent", "Tuzlukçu", "Yalıhüyük", "Yunak",
];

/**
 * Areas of one zone: an İlçe dropdown per row and the neighbourhoods (mahalle)
 * served there. Customers can only pick these neighbourhoods.
 */
function AreasEditor({ value, onChange }: { value: ZoneArea[]; onChange: (v: ZoneArea[]) => void }) {
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const set = (i: number, a: ZoneArea) => onChange(value.map((x, j) => (j === i ? a : x)));
  const add = (i: number) => {
    const names = (drafts[i] ?? "")
      .split(",")
      .map((n) => n.trim().replace(/\s+(Mahallesi|Mah\.?|Mh\.?)$/i, "").replace(/^./, (c) => c.toLocaleUpperCase("tr-TR")))
      .filter((n) => n.length >= 2);
    if (!names.length) return;
    const have = new Set(value[i].neighbourhoods.map((n) => n.toLocaleLowerCase("tr-TR")));
    set(i, { ...value[i], neighbourhoods: [...value[i].neighbourhoods, ...names.filter((n) => !have.has(n.toLocaleLowerCase("tr-TR")))].sort((a, b) => a.localeCompare(b, "tr")) });
    setDrafts({ ...drafts, [i]: "" });
  };
  const used = new Set(value.map((a) => a.district));
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink-900">Teslimat yapılan yerler (Konya)</legend>
      <p className="mt-0.5 text-sm text-ink-600">İlçeyi seçin ve teslimat yaptığınız mahalleleri ekleyin. Müşteriler adres seçerken yalnızca bu mahalleleri listeden seçebilir.</p>
      <ul className="mt-3 space-y-3">
        {value.map((a, i) => (
          <li key={i} className="rounded-lg border border-line bg-white p-3">
            <div className="flex flex-wrap items-end gap-2">
              <label className="text-sm font-semibold text-ink-900">
                İlçe
                <select
                  value={a.district}
                  onChange={(e) => set(i, { ...a, district: e.target.value })}
                  className="mt-1 block min-h-[42px] min-w-[180px] rounded-lg border border-line bg-white px-3 font-normal"
                >
                  {!KONYA_DISTRICTS.includes(a.district) && <option value={a.district}>{a.district || "İlçe seçin"}</option>}
                  {KONYA_DISTRICTS.map((d) => (
                    <option key={d} value={d} disabled={d !== a.district && used.has(d)}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-[220px] flex-1 text-sm font-semibold text-ink-900">
                Mahalle ekle
                <span className="mt-1 flex gap-2">
                  <input
                    value={drafts[i] ?? ""}
                    onChange={(e) => setDrafts({ ...drafts, [i]: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        add(i);
                      }
                    }}
                    placeholder="Örn. Akabe — birden fazlası için virgülle ayırın"
                    className="block min-h-[42px] w-full rounded-lg border border-line bg-white px-3 font-normal"
                  />
                  <button type="button" onClick={() => add(i)} className={btn.secondary}>
                    <Plus className="h-4 w-4" /> Ekle
                  </button>
                </span>
              </label>
              {value.length > 1 && (
                <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className={btn.secondary} aria-label={`${a.district} satırını sil`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            {a.neighbourhoods.length ? (
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`${a.district} mahalleleri`}>
                {a.neighbourhoods.map((n) => (
                  <li key={n} className="inline-flex items-center gap-1 rounded-full bg-cream-100 py-1 pl-3 pr-1 text-sm text-forest-900">
                    {n}
                    <button
                      type="button"
                      onClick={() => set(i, { ...a, neighbourhoods: a.neighbourhoods.filter((x) => x !== n) })}
                      className="grid h-6 w-6 place-items-center rounded-full hover:bg-white"
                      aria-label={`${n} mahallesini kaldır`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-error">Henüz mahalle eklenmedi.</p>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onChange([...value, { district: KONYA_DISTRICTS.find((d) => !used.has(d)) ?? "", neighbourhoods: [] }])}
        className={`${btn.secondary} mt-3`}
      >
        <Plus className="h-4 w-4" /> İlçe ekle
      </button>
    </fieldset>
  );
}

function useRun() {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return toast("error", r.error ?? "Hata");
      toast("ok", r.message ?? "Kaydedildi.");
      after?.();
      router.refresh();
    });
  return { run, pending };
}

export function DeliveryManager({ zones, slots, schedule }: { zones: ZoneRow[]; slots: SlotRow[]; schedule: Schedule }) {
  return (
    <div className="space-y-8">
      <Zones zones={zones} />
      <Slots slots={slots} />
      <ScheduleCard schedule={schedule} />
    </div>
  );
}

// ─── Zones ──────────────────────────────────────────────────────────

function Zones({ zones }: { zones: ZoneRow[] }) {
  const [editing, setEditing] = useState<ZoneRow | "new" | null>(null);
  const { run } = useRun();
  return (
    <Card
      title="Teslimat bölgeleri ve ücretleri"
      description="Yalnızca burada tanımlı Konya ilçe/mahallelerine sipariş verilebilir; diğer adreslere sipariş kapalıdır. Mağazaya uzaklığa göre bölgeler oluşturun (örn. “Yakın — 0–3 km”, “Orta — 3–7 km”) ve her birine ücret verin. Müşteriler yalnızca aktif bölgelerde listelediğiniz mahalleleri seçebilir; pasif bölgelerin mahalleleri listede görünmez."
      actions={
        !editing && (
          <button type="button" className={btn.primary} onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Yeni bölge
          </button>
        )
      }
    >
      {editing && <ZoneEditor key={editing === "new" ? "new" : editing.id} zone={editing === "new" ? null : editing} nextOrder={zones.length} onDone={() => setEditing(null)} />}
      {zones.length === 0 && !editing && <p className="rounded-lg bg-cream-100 p-4 text-sm text-ink-600">Henüz bölge yok. Bölge eklenene kadar sitede sipariş alınmaz.</p>}
      <ul className="divide-y divide-line">
        {zones.map((z) => (
          <li key={z.id} className="flex flex-wrap items-start gap-3 py-3">
            <MapPin className="mt-1 h-5 w-5 shrink-0 text-gold-600" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-forest-900">
                {z.name} · {z.fee === 0 ? "Ücretsiz" : formatTry(z.fee)} {!z.isActive && <Badge>Pasif</Badge>}
              </p>
              <p className="text-xs text-ink-600">
                {z.minOrderAmount != null && `En az sipariş ${formatTry(z.minOrderAmount)} · `}
                {z.freeDeliveryThreshold != null && `${formatTry(z.freeDeliveryThreshold)} üzeri ücretsiz · `}
                {z.areas.map((a) => (a.neighbourhoods.length ? `${a.district} (${a.neighbourhoods.length} mahalle)` : `${a.district} (mahalle yazılmamış)`)).join(", ")}
              </p>
            </div>
            <button type="button" className={btn.ghost} onClick={() => setEditing(z)} aria-label={`${z.name} düzenle`}>
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={`${btn.ghost} text-error`}
              aria-label={`${z.name} sil`}
              onClick={() => confirmDanger(`“${z.name}” bölgesi silinsin mi?`) && run(() => deleteZoneAction(z.id))}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ZoneEditor({ zone, nextOrder, onDone }: { zone: ZoneRow | null; nextOrder: number; onDone: () => void }) {
  const toast = useToast();
  const { run, pending } = useRun();
  const [f, setF] = useState({
    name: zone?.name ?? "",
    fee: zone?.fee.toString() ?? "",
    minOrderAmount: zone?.minOrderAmount?.toString() ?? "",
    freeDeliveryThreshold: zone?.freeDeliveryThreshold?.toString() ?? "",
    areas: zone?.areas.length ? zone.areas.map((a) => ({ district: a.district, neighbourhoods: [...a.neighbourhoods] })) : [{ district: "Karatay", neighbourhoods: [] as string[] }],
    isActive: zone?.isActive ?? true,
    sortOrder: zone?.sortOrder ?? nextOrder,
  });
  const submit = () => {
    const fee = toMoney(f.fee);
    const min = toMoney(f.minOrderAmount);
    const free = toMoney(f.freeDeliveryThreshold);
    if (fee == null || Number.isNaN(fee)) return toast("error", "Teslimat ücretini rakamla girin (ücretsizse 0).");
    if (Number.isNaN(min) || Number.isNaN(free)) return toast("error", "Tutarları yalnızca rakamla girin.");
    const areas = f.areas.filter((a) => a.district && a.neighbourhoods.length);
    if (!areas.length) return toast("error", "En az bir ilçe seçip teslimat yaptığınız mahalleleri ekleyin.");
    const empty = f.areas.find((a) => a.district && !a.neighbourhoods.length);
    if (empty) return toast("error", `${empty.district} için en az bir mahalle ekleyin ya da satırı silin.`);
    run(() => saveZoneAction({ name: f.name, fee, minOrderAmount: min, freeDeliveryThreshold: free, areas, isActive: f.isActive, sortOrder: f.sortOrder }, zone?.id), onDone);
  };
  return (
    <form
      className="mb-6 rounded-lg border border-gold-400/60 bg-cream-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="grid gap-4 md:grid-cols-4">
        <Field label="Bölge adı" className="md:col-span-1">
          {(id) => <TextInput id={id} value={f.name} required maxLength={60} placeholder="Yakın bölge" onChange={(e) => setF({ ...f, name: e.target.value })} />}
        </Field>
        <Field label="Teslimat ücreti (₺)" hint="Ücretsizse 0">
          {(id) => <TextInput id={id} inputMode="decimal" required value={f.fee} onChange={(e) => setF({ ...f, fee: e.target.value })} />}
        </Field>
        <Field label="En az sipariş (₺)" hint="Boş: genel ayar">
          {(id) => <TextInput id={id} inputMode="decimal" value={f.minOrderAmount} onChange={(e) => setF({ ...f, minOrderAmount: e.target.value })} />}
        </Field>
        <Field label="Ücretsiz teslimat (₺ ve üzeri)" hint="Boş: yok">
          {(id) => <TextInput id={id} inputMode="decimal" value={f.freeDeliveryThreshold} onChange={(e) => setF({ ...f, freeDeliveryThreshold: e.target.value })} />}
        </Field>
        <div className="md:col-span-4">
          <AreasEditor value={f.areas} onChange={(areas) => setF({ ...f, areas })} />
        </div>
        <div className="md:col-span-2">
          <Toggle checked={f.isActive} onChange={(x) => setF({ ...f, isActive: x })} label="Aktif" />
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <button type="submit" className={btn.primary} disabled={pending}>
          <Save className="h-4 w-4" /> Kaydet
        </button>
        <button type="button" className={btn.secondary} onClick={onDone}>
          Vazgeç
        </button>
      </div>
    </form>
  );
}

// ─── Slots ──────────────────────────────────────────────────────────

function Slots({ slots }: { slots: SlotRow[] }) {
  const [editing, setEditing] = useState<SlotRow | "new" | null>(null);
  const { run } = useRun();
  return (
    <Card
      title="Teslimat saat aralıkları"
      description="Müşteri sipariş verirken gün ve saat aralığı seçer. Sipariş sınırı, o aralıkta en fazla kaç sipariş alınacağıdır (boş = sınırsız). İptal ve iade edilen siparişler sınırdan düşülür."
      actions={
        !editing && (
          <button type="button" className={btn.primary} onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Yeni aralık
          </button>
        )
      }
    >
      {editing && <SlotEditor key={editing === "new" ? "new" : editing.id} slot={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      {slots.length === 0 && !editing && <p className="rounded-lg bg-cream-100 p-4 text-sm text-ink-600">Henüz saat aralığı yok. Aralık eklenene kadar sitede sipariş alınmaz.</p>}
      <ul className="divide-y divide-line">
        {slots.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
            <Clock className="h-5 w-5 shrink-0 text-gold-600" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-forest-900">
                {s.startTime}–{s.endTime} {!s.isActive && <Badge>Pasif</Badge>}
              </p>
              <p className="text-xs text-ink-600">
                {s.weekdays.length === 7 ? "Her gün" : s.weekdays.map((d) => WEEKDAYS_SHORT[d]).join(", ")} · {s.capacity == null ? "Sınırsız" : `En fazla ${s.capacity} sipariş`}
              </p>
            </div>
            <button type="button" className={btn.ghost} onClick={() => setEditing(s)} aria-label={`${s.startTime}–${s.endTime} düzenle`}>
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={`${btn.ghost} text-error`}
              aria-label={`${s.startTime}–${s.endTime} sil`}
              onClick={() => confirmDanger(`${s.startTime}–${s.endTime} aralığı silinsin mi? Bu aralıktaki mevcut siparişler etkilenmez.`) && run(() => deleteSlotAction(s.id))}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function SlotEditor({ slot, onDone }: { slot: SlotRow | null; onDone: () => void }) {
  const toast = useToast();
  const { run, pending } = useRun();
  const [f, setF] = useState({
    startTime: slot?.startTime ?? "10:00",
    endTime: slot?.endTime ?? "13:00",
    capacity: slot?.capacity?.toString() ?? "",
    weekdays: slot?.weekdays ?? [1, 2, 3, 4, 5, 6],
    isActive: slot?.isActive ?? true,
  });
  const submit = () => {
    const cap = f.capacity.trim() ? Number(f.capacity) : null;
    if (cap != null && (!Number.isInteger(cap) || cap < 1)) return toast("error", "Sipariş sınırı 1 veya daha büyük bir tam sayı olmalı.");
    run(() => saveSlotAction({ startTime: f.startTime, endTime: f.endTime, capacity: cap, weekdays: f.weekdays, isActive: f.isActive }, slot?.id), onDone);
  };
  return (
    <form
      className="mb-6 rounded-lg border border-gold-400/60 bg-cream-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Başlangıç">{(id) => <TextInput id={id} type="time" required value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} />}</Field>
        <Field label="Bitiş">{(id) => <TextInput id={id} type="time" required value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value })} />}</Field>
        <Field label="Sipariş sınırı" hint="Boş = sınırsız">
          {(id) => <TextInput id={id} inputMode="numeric" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value.replace(/\D/g, "") })} />}
        </Field>
      </div>
      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-forest-900">Günler</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => {
            const on = f.weekdays.includes(d);
            return (
              <label key={d} className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border px-3 text-sm ${on ? "border-forest-900 bg-forest-900 text-cream-50" : "border-line bg-white"}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => setF({ ...f, weekdays: on ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d] })} />
                {WEEKDAYS[d]}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-4">
        <Toggle checked={f.isActive} onChange={(x) => setF({ ...f, isActive: x })} label="Aktif" />
      </div>
      <div className="mt-4 flex gap-2">
        <button type="submit" className={btn.primary} disabled={pending}>
          <Save className="h-4 w-4" /> Kaydet
        </button>
        <button type="button" className={btn.secondary} onClick={onDone}>
          Vazgeç
        </button>
      </div>
    </form>
  );
}

// ─── Schedule ───────────────────────────────────────────────────────

function ScheduleCard({ schedule }: { schedule: Schedule }) {
  const toast = useToast();
  const { run, pending } = useRun();
  const [cutoffH, setCutoffH] = useState(String(Math.floor(schedule.slotCutoffMinutes / 60)));
  const [cutoffM, setCutoffM] = useState(String(schedule.slotCutoffMinutes % 60));
  const [days, setDays] = useState(String(schedule.bookingDaysAhead));
  const [closed, setClosed] = useState(schedule.closedDates.join("\n"));
  const submit = () => {
    const h = Number(cutoffH || 0);
    const m = Number(cutoffM || 0);
    const d = Number(days || 0);
    if (![h, m, d].every((n) => Number.isInteger(n) && n >= 0)) return toast("error", "Süreleri tam sayı olarak girin.");
    const dates = closed
      .split(/[\s,]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    const bad = dates.find((x) => !/^\d{4}-\d{2}-\d{2}$/.test(x));
    if (bad) return toast("error", `Kapalı gün tarihini YYYY-AA-GG biçiminde yazın: ${bad}`);
    run(() => saveScheduleAction({ slotCutoffMinutes: h * 60 + m, bookingDaysAhead: d, closedDates: Array.from(new Set(dates)).sort() }));
  };
  return (
    <Card title="Sipariş kapanış süresi ve takvim" description="Bir saat aralığı, başlangıcından bu kadar önce siparişe kapanır. Kapalı günlerde (tatil, bayram) hiçbir aralık gösterilmez.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Kapanış süresi — saat">{(id) => <TextInput id={id} inputMode="numeric" value={cutoffH} onChange={(e) => setCutoffH(e.target.value.replace(/\D/g, ""))} />}</Field>
          <Field label="Kapanış süresi — dakika">{(id) => <TextInput id={id} inputMode="numeric" value={cutoffM} onChange={(e) => setCutoffM(e.target.value.replace(/\D/g, ""))} />}</Field>
          <Field label="Kaç gün sonrasına kadar" hint="0 = yalnızca bugün">
            {(id) => <TextInput id={id} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))} />}
          </Field>
          <Field label="Kapalı günler" hint="Her satıra bir tarih, örn. 2027-01-01" className="sm:col-span-3">
            {(id) => <TextArea id={id} rows={3} value={closed} onChange={(e) => setClosed(e.target.value)} />}
          </Field>
        </div>
        <button type="submit" className={`${btn.primary} mt-4`} disabled={pending}>
          <Save className="h-4 w-4" /> Kaydet
        </button>
      </form>
    </Card>
  );
}
