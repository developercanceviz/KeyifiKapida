"use client";

import { useEffect, useMemo, useState } from "react";
import { Home, LocateFixed, MapPin } from "lucide-react";
import { useSite } from "@/components/layout/SiteProvider";
import { formatTry } from "@/lib/catalog/query";
import { deliveryDistricts, norm, type PublicZone } from "@/lib/delivery/shared";
import { cn } from "@/lib/utils";
import { SidePanel } from "./SidePanel";
import { addressText, useDelivery, type AddressTitle, type DeliveryAddress } from "./DeliveryProvider";
import { useToast } from "./ToastProvider";

type Step = "start" | "loc" | "found" | "man" | "det";
type Draft = Omit<DeliveryAddress, "key">;

const blank = (district: string, neighbourhood: string): Draft => ({ title: "Ev", district, neighbourhood, street: "", buildingNo: "", floor: "", flat: "", directions: "" });
const tl0 = (n: number) => formatTry(n).replace(/,00$/, "");
const zoneLine = (z: PublicZone | null) =>
  z
    ? [`Teslimat ${z.fee === 0 ? "ücretsiz" : tl0(z.fee)}`, z.minOrderAmount != null && `en az ${tl0(z.minOrderAmount)}`, z.freeDeliveryThreshold != null && `${tl0(z.freeDeliveryThreshold)} üzeri ücretsiz`]
        .filter(Boolean)
        .join(" · ")
    : "Bu mahalleye henüz teslimat yok";

/** "Akabe Mahallesi" → "Akabe" */
const cleanHood = (s: string) => s.replace(/\s+(Mahallesi|Mah\.?|Mh\.?)$/i, "").trim();

export function AddressPicker() {
  const d = useDelivery();
  const site = useSite();
  const toast = useToast();
  const [step, setStep] = useState<Step>("start");
  const [district, setDistrict] = useState("");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [locNote, setLocNote] = useState<string | null>(null);

  useEffect(() => {
    if (!d.pickerOpen) return;
    setErr(null);
    setLocNote(null);
    if (d.pickerStart === "locate") locate();
    else setStep(d.pickerStart === "manual" ? "man" : "start");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.pickerOpen]);

  const districts = useMemo(() => {
    const open = deliveryDistricts(site.delivery.zones);
    const closed = deliveryDistricts([{ areas: site.delivery.closed }]);
    const map = new Map<string, { district: string; whole: boolean; hoods: Set<string> }>();
    for (const x of [...open, ...closed]) {
      const e = map.get(norm(x.district)) ?? { district: x.district, whole: false, hoods: new Set<string>() };
      if (open.includes(x) && x.whole) e.whole = true;
      x.neighbourhoods.forEach((n) => e.hoods.add(n));
      map.set(norm(x.district), e);
    }
    return Array.from(map.values()).sort((a, b) => a.district.localeCompare(b.district, "tr"));
  }, [site.delivery]);

  const options = useMemo(() => {
    const q = norm(search);
    const list: { district: string; neighbourhood: string }[] = [];
    for (const x of districts) {
      if (district && x.district !== district) continue;
      for (const n of Array.from(x.hoods).sort((a, b) => a.localeCompare(b, "tr"))) if (!q || norm(n).includes(q)) list.push({ district: x.district, neighbourhood: n });
      // A whole-district zone accepts any neighbourhood: offer what the buyer typed.
      if (x.whole && q.length >= 3 && !Array.from(x.hoods).some((n) => norm(n) === q)) list.push({ district: x.district, neighbourhood: cleanHood(search.trim()).replace(/^./, (c) => c.toLocaleUpperCase("tr-TR")) });
    }
    return list;
  }, [districts, district, search]);

  const pick = (district: string, neighbourhood: string) => {
    setDraft((cur) => (cur && cur.district === district && cur.neighbourhood === neighbourhood ? cur : blank(district, neighbourhood)));
    setErr(null);
    setStep("det");
  };

  const locate = () => {
    setStep("loc");
    setLocNote(null);
    if (!("geolocation" in navigator)) {
      setLocNote("Tarayıcınız konum paylaşımını desteklemiyor. Mahallenizi elle seçin.");
      return setStep("man");
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=tr&lat=${latitude}&lon=${longitude}`);
          const j = (await r.json()) as { address?: Record<string, string> };
          const a = j.address ?? {};
          const hood = cleanHood(a.suburb || a.neighbourhood || a.quarter || a.village || "");
          const dist = [a.city_district, a.town, a.county, a.district, a.municipality].filter(Boolean).map((x) => x.replace(/\s+İlçesi$/i, ""));
          const match = districts.find((x) => dist.some((y) => norm(y) === norm(x.district)));
          if (!hood || !match) {
            setLocNote("Konumunuz teslimat bölgemizde bulunamadı. Mahallenizi elle seçebilirsiniz.");
            return setStep("man");
          }
          setDraft({ ...blank(match.district, hood), street: a.road ?? "", buildingNo: a.house_number ?? "" });
          setStep("found");
        } catch {
          setLocNote("Konum bulunamadı. Mahallenizi elle seçin.");
          setStep("man");
        }
      },
      () => {
        setLocNote("Konum izni verilmedi. Mahallenizi elle seçin.");
        setStep("man");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const save = () => {
    if (!draft) return;
    if (!draft.street.trim() || !draft.buildingNo.trim()) return setErr("Cadde/sokak ve bina numarasını yazın.");
    const a: DeliveryAddress = { ...draft, street: draft.street.trim(), buildingNo: draft.buildingNo.trim(), key: `loc-${Date.now()}` };
    d.choose(a);
    const z = d.zoneFor(a.district, a.neighbourhood).zone;
    toast(z ? `Adres kaydedildi.${d.earliest ? ` En erken: ${d.earliest}` : ""}` : "Adres kaydedildi; bu mahalleye henüz teslimat yok");
    d.finishPicker();
  };

  const chooseSaved = (a: DeliveryAddress) => {
    d.choose(a);
    d.finishPicker();
  };

  const field = (k: keyof Draft, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="mb-2.5 block text-sm font-semibold text-ink-900">
      {label}
      <input
        {...props}
        value={(draft?.[k] as string) ?? ""}
        onChange={(e) => setDraft((x) => (x ? { ...x, [k]: e.target.value } : x))}
        className="mt-1 block h-12 w-full rounded-[10px] border border-[#cfc6b0] bg-white px-3 text-base font-normal text-ink-900"
      />
    </label>
  );

  const zone = draft ? d.zoneFor(draft.district, draft.neighbourhood).zone : null;
  const back =
    step === "man"
      ? { label: "Geri", onClick: () => setStep("start") }
      : step === "det" || step === "found"
        ? { label: "Mahalle değiştir", onClick: () => setStep("man") }
        : undefined;

  return (
    <SidePanel open={d.pickerOpen} onClose={d.closePicker} label="Teslimat adresi">
      {step === "start" && (
        <>
          <h2 className="pr-12 font-display text-[28px] text-forest-900">Teslimat adresi</h2>
          <p className="mb-4 mt-1.5 text-ink-600">Konya içinde, açık mahallelere teslimat yapıyoruz.</p>
          {d.addresses.length > 0 && (
            <>
              <p className="font-bold text-forest-900">Kayıtlı adreslerim</p>
              <div className="mb-5 mt-2 grid gap-2">
                {d.addresses.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() => chooseSaved(a)}
                    className={cn("flex items-center gap-3 rounded-[14px] border bg-white px-3.5 py-3 text-left", d.address?.key === a.key ? "border-2 border-forest-900" : "border-line")}
                  >
                    <Home aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-800" />
                    <span className="min-w-0 flex-1">
                      <b className="block text-forest-900">{a.title}</b>
                      <small className="block truncate text-[13px] text-ink-600">{addressText(a)}, {a.district}</small>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          <button type="button" onClick={locate} className="btn-gold flex w-full min-h-[50px] gap-2 font-extrabold">
            <LocateFixed aria-hidden="true" className="h-5 w-5" /> Konumumu bul
          </button>
          <button type="button" onClick={() => setStep("man")} className="btn mt-2.5 w-full min-h-[50px] border border-forest-900 font-bold text-forest-900">
            Adresi elle seç
          </button>
          <p className="mt-3 text-[13px] text-ink-600">Konumunuz yalnızca adresinizi bulmak için kullanılır ve OpenStreetMap’e gönderilir; saklanmaz.</p>
        </>
      )}

      {step === "loc" && (
        <>
          <h2 className="pr-12 font-display text-[28px] text-forest-900">Konumunuz bulunuyor</h2>
          <div className="my-3 grid min-h-[150px] place-items-center rounded-[14px] border border-dashed border-[#cfc6b0] bg-cream-100 p-4 text-center text-sm text-ink-600">
            <span>
              <span className="mr-2 inline-block h-[18px] w-[18px] animate-spin rounded-full border-[3px] border-line border-t-forest-900 align-middle" />
              Konum alınıyor…
            </span>
          </div>
        </>
      )}

      {step === "found" && draft && (
        <>
          <h2 className="pr-12 font-display text-[28px] text-forest-900">Burası mı?</h2>
          <div className="my-3 grid min-h-[150px] place-items-center rounded-[14px] border border-dashed border-[#cfc6b0] bg-cream-100 p-4 text-center text-sm text-ink-600">
            <span>
              <b className="block text-[17px] text-ink-900">
                {draft.neighbourhood} Mah.{draft.street && `, ${draft.street}`}
              </b>
              {draft.district} / Konya
              <span className="mt-2 block">{zoneLine(zone)}</span>
            </span>
          </div>
          <button type="button" onClick={() => setStep("det")} className="btn-gold mt-2 w-full min-h-[50px] font-extrabold">
            Evet, burası
          </button>
          <button type="button" onClick={() => setStep("man")} className="btn mt-2.5 w-full min-h-[50px] border border-forest-900 font-bold text-forest-900">
            Hayır, elle seçeyim
          </button>
        </>
      )}

      {step === "man" && (
        <>
          <h2 className="pr-12 font-display text-[28px] text-forest-900">Mahallenizi seçin</h2>
          {locNote && <p className="mt-3 rounded-[10px] bg-[#fbe9c4] px-3 py-2.5 text-sm">{locNote}</p>}
          <label className="mb-2.5 mt-3 block text-sm font-semibold">
            İlçe
            <select value={district} onChange={(e) => setDistrict(e.target.value)} className="mt-1 block h-12 w-full rounded-[10px] border border-[#cfc6b0] bg-white px-3 text-base font-normal">
              <option value="">Tüm ilçeler</option>
              {districts.map((x) => (
                <option key={x.district}>{x.district}</option>
              ))}
            </select>
          </label>
          <label className="mb-2.5 block text-sm font-semibold">
            Mahalle ara
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Örn. Akabe"
              autoComplete="off"
              className="mt-1 block h-12 w-full rounded-[10px] border border-[#cfc6b0] bg-white px-3 text-base font-normal"
            />
          </label>
          <div className="mt-2 max-h-[320px] overflow-auto rounded-xl border border-line bg-white">
            {options.length ? (
              options.map((o) => {
                const z = d.zoneFor(o.district, o.neighbourhood).zone;
                return (
                  <button
                    key={`${o.district}|${o.neighbourhood}`}
                    type="button"
                    onClick={() => pick(o.district, o.neighbourhood)}
                    className="flex w-full items-center gap-3 border-b border-line px-3 py-2.5 text-left last:border-0 hover:bg-cream-50"
                  >
                    <span className="flex-1">
                      <b className="block text-forest-900">{o.neighbourhood}</b>
                      <small className="text-[13px] text-ink-600">{o.district}</small>
                    </span>
                    <small className="text-[13px] text-ink-600">{z ? `Teslimat ${z.fee === 0 ? "ücretsiz" : tl0(z.fee)}` : "Henüz yok"}</small>
                  </button>
                );
              })
            ) : (
              <p className="p-3 text-sm">
                {search.trim().length < 3 && districts.some((x) => x.whole) ? "Mahallenizin adını yazın." : "Bu isimde mahalle bulunamadı. Yazımı kontrol edin."}
              </p>
            )}
          </div>
        </>
      )}

      {step === "det" && draft && (
        <>
          <h2 className="pr-12 font-display text-[28px] text-forest-900">Adres ayrıntıları</h2>
          <div className="my-3 flex items-center gap-2.5 rounded-[14px] border border-line bg-white px-3.5 py-3">
            <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-800" />
            <div>
              <b className="text-forest-900">
                {draft.neighbourhood} Mah., {draft.district}
              </b>
              <small className="block text-[13px] text-ink-600">{zoneLine(zone)}</small>
            </div>
          </div>
          {!zone && <p className="mb-3 rounded-[10px] bg-[#f8ddd6] px-3 py-2.5 text-sm text-[#6d1f10]">Adresinizi kaydedebilirsiniz ama bu mahalleye henüz sipariş veremezsiniz.</p>}
          {field("street", "Cadde / sokak", { autoComplete: "address-line1", placeholder: "Yazmaya başlayın" })}
          <div className="grid grid-cols-3 gap-2">
            {field("buildingNo", "Bina no", { inputMode: "numeric" })}
            {field("floor", "Kat", { inputMode: "numeric" })}
            {field("flat", "Daire", { inputMode: "numeric" })}
          </div>
          {field("directions", "Adres tarifi (isteğe bağlı)", { placeholder: "Örn. eczanenin yanındaki bina" })}
          <b className="text-sm text-forest-900">Adres adı</b>
          <div className="mb-3.5 mt-1.5 grid grid-cols-3 gap-2">
            {(["Ev", "İş", "Diğer"] as AddressTitle[]).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={draft.title === t}
                onClick={() => setDraft({ ...draft, title: t })}
                className={cn("min-h-[44px] rounded-[10px] border font-bold", draft.title === t ? "border-forest-900 bg-forest-900 text-white" : "border-[#cfc6b0] bg-white text-forest-900")}
              >
                {t}
              </button>
            ))}
          </div>
          {err && (
            <p role="alert" className="mb-3 rounded-[10px] bg-[#f8ddd6] px-3 py-2.5 text-sm text-[#6d1f10]">
              {err}
            </p>
          )}
          <button type="button" onClick={save} className="btn-gold w-full min-h-[50px] font-extrabold">
            Adresi kaydet
          </button>
        </>
      )}
      {back && (
        <button type="button" onClick={back.onClick} className="order-first mb-3 inline-flex min-h-[40px] w-fit items-center rounded-xl border border-forest-900 px-3 font-bold text-forest-900">
          ← {back.label}
        </button>
      )}
    </SidePanel>
  );
}
