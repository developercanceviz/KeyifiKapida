"use client";

import { useSite } from "@/components/layout/SiteProvider";
import { addressText, useDelivery } from "@/components/shop/DeliveryProvider";
import { formatTry } from "@/lib/catalog/query";
import Link from "next/link";

const tl0 = (n: number) => formatTry(n).replace(/,00$/, "");

/** Hero box: "Teslimat adresiniz" with Konumumu bul / Elle seç, or the chosen address. */
export function HeroAddressBox() {
  const site = useSite();
  const d = useDelivery();
  const a = d.address;
  const z = d.zone;
  if (!site.orders.enabled)
    return (
      <div className="grid max-w-[480px] gap-2.5 rounded-2xl bg-forest-900 p-4">
        <b className="text-[17px]">Online sipariş yakında</b>
        <Link href="/urunler" className="btn-gold min-h-[50px] font-extrabold">
          Ürünlere bak
        </Link>
      </div>
    );
  return (
    <div className="grid max-w-[480px] gap-2.5 rounded-2xl bg-forest-900 p-4">
      {a ? (
        <>
          <div>
            <b className="block text-[17px]">
              {a.title} · {addressText(a)}
            </b>
            <small className="block text-sm text-[#c9d6cf]">
              {a.district} ·{" "}
              {z
                ? `Teslimat ${z.fee === 0 ? "ücretsiz" : tl0(z.fee)}${z.freeDeliveryThreshold != null ? `, ${tl0(z.freeDeliveryThreshold)} üzeri ücretsiz` : ""}${d.earliest ? ` · En erken ${d.earliest}` : ""}`
                : "Bu mahalleye henüz teslimat yok"}
            </small>
          </div>
          <button type="button" onClick={() => d.openPicker()} className="min-h-[44px] rounded-xl border border-white px-4 font-bold text-white">
            Adresi değiştir
          </button>
        </>
      ) : (
        <>
          <div>
            <b className="block text-[17px]">Teslimat adresiniz</b>
            <small className="block text-sm text-[#c9d6cf]">Mahalleniz bulununca ücret ve en erken saat görünür.</small>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => d.openPicker(undefined, "locate")} className="btn-gold min-h-[50px] font-extrabold">
              Konumumu bul
            </button>
            <button type="button" onClick={() => d.openPicker(undefined, "manual")} className="min-h-[50px] rounded-xl border border-white px-4 font-bold text-white">
              Elle seç
            </button>
          </div>
        </>
      )}
    </div>
  );
}
