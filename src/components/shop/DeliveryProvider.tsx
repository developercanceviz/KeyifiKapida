"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { deliveryDaysAction, myAddressesAction } from "@/app/shop-actions";
import { useSite } from "@/components/layout/SiteProvider";
import { addDays, istanbulDate, matchZone, norm, type DayOption, type PublicZone } from "@/lib/delivery/shared";

export type AddressTitle = "Ev" | "İş" | "Diğer";

/** Where the order goes. `id` is set for an address saved in the buyer's account. */
export interface DeliveryAddress {
  key: string;
  id?: string;
  title: AddressTitle;
  district: string;
  neighbourhood: string;
  street: string;
  buildingNo: string;
  floor: string;
  flat: string;
  directions: string;
  /** Older saved addresses only have a single line */
  line?: string;
  fullName?: string;
  phone?: string;
}

export const addressText = (a: DeliveryAddress) => {
  if (!a.street && a.line) return `${a.neighbourhood} Mah., ${a.line}`;
  const main = [a.street, a.buildingNo && `No:${a.buildingNo}`, a.floor && `Kat:${a.floor}`, a.flat && `D:${a.flat}`].filter(Boolean).join(" ");
  return `${a.neighbourhood} Mah., ${main}`;
};

interface DeliveryCtx {
  address: DeliveryAddress | null;
  addresses: DeliveryAddress[];
  /** Delivery zone of the chosen address (null: none chosen or no delivery there) */
  zone: PublicZone | null;
  /** The chosen neighbourhood is known but delivery has not started there */
  noService: boolean;
  zoneFor: (district: string, neighbourhood: string) => { zone: PublicZone | null; noService: boolean };
  choose: (a: DeliveryAddress) => void;
  /** Bookable days (null while loading) */
  days: DayOption[] | null;
  /** "Yarın 10:00–12:00" */
  earliest: string | null;
  firstSlot: { date: string; start: string; end: string } | null;
  refreshDays: () => void;
  pickerOpen: boolean;
  /** First screen of the picker: saved addresses, locate right away, or the neighbourhood list */
  pickerStart: "start" | "locate" | "manual";
  /** Opens the address picker; `then` runs after an address is saved (e.g. add to cart) */
  openPicker: (then?: () => void, start?: "start" | "locate" | "manual") => void;
  closePicker: () => void;
  finishPicker: () => void;
}

const KEY = "kk_addr_v1";
const LIST = "kk_addrs_v1";
const Ctx = createContext<DeliveryCtx | null>(null);

export function useDelivery(): DeliveryCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDelivery must be used inside DeliveryProvider");
  return c;
}

const read = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const validAddress = (a: unknown): a is DeliveryAddress =>
  !!a && typeof a === "object" && typeof (a as DeliveryAddress).key === "string" && typeof (a as DeliveryAddress).district === "string" && typeof (a as DeliveryAddress).neighbourhood === "string";
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private mode */
  }
};

export function relativeDay(date: string): string {
  const today = istanbulDate();
  if (date === today) return "Bugün";
  if (date === addDays(today, 1)) return "Yarın";
  return new Intl.DateTimeFormat("tr-TR", { weekday: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

export function DeliveryProvider({ children }: { children: React.ReactNode }) {
  const site = useSite();
  const pathname = usePathname();
  const [address, setAddress] = useState<DeliveryAddress | null>(null);
  const [local, setLocal] = useState<DeliveryAddress[]>([]);
  const [saved, setSaved] = useState<DeliveryAddress[]>([]);
  const [days, setDays] = useState<DayOption[] | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerStart, setPickerStart] = useState<"start" | "locate" | "manual">("start");
  const pending = useRef<(() => void) | null>(null);

  useEffect(() => {
    // Ignore damaged/old-format entries instead of crashing every page.
    const a = read<unknown>(KEY, null);
    setAddress(validAddress(a) ? a : null);
    const l = read<unknown>(LIST, []);
    setLocal(Array.isArray(l) ? l.filter(validAddress) : []);
  }, []);

  // Account addresses for signed-in buyers (the kk_cs cookie is a non-secret hint).
  useEffect(() => {
    if (!/(?:^|;\s*)kk_cs=1/.test(document.cookie)) return setSaved([]);
    myAddressesAction().then((r) => {
      if (!r.ok || !r.data) return;
      setSaved(
        r.data.map((a) => ({
          key: `acc-${a.id}`,
          id: a.id,
          title: (["Ev", "İş", "Diğer"].includes(a.title) ? a.title : "Diğer") as AddressTitle,
          district: a.district,
          neighbourhood: a.neighbourhood,
          street: a.street ?? "",
          buildingNo: a.buildingNo ?? "",
          floor: a.floor ?? "",
          flat: a.flat ?? "",
          directions: a.directions ?? "",
          line: a.line,
          fullName: a.fullName,
          phone: a.phone,
        })),
      );
    });
  }, [pathname]);

  const refreshDays = useCallback(() => {
    if (!site.orders.enabled) return setDays([]);
    deliveryDaysAction().then((r) => setDays(r.ok ? r.data! : []));
  }, [site.orders.enabled]);
  useEffect(() => {
    refreshDays();
    const t = setInterval(refreshDays, 120_000);
    return () => clearInterval(t);
  }, [refreshDays]);

  const zoneFor = useCallback(
    (district: string, neighbourhood: string) => {
      const zone = matchZone(site.delivery.zones, district, neighbourhood);
      if (zone) return { zone, noService: false };
      const d = norm(district);
      const n = norm(neighbourhood);
      const listedClosed = site.delivery.closed.some((a) => norm(a.district) === d && (a.neighbourhoods.length === 0 || a.neighbourhoods.some((x) => norm(x) === n)));
      return { zone: null, noService: listedClosed || !!district };
    },
    [site.delivery],
  );

  const value = useMemo<DeliveryCtx>(() => {
    const z = address ? zoneFor(address.district, address.neighbourhood) : { zone: null, noService: false };
    let first: DeliveryCtx["firstSlot"] = null;
    for (const d of days ?? []) {
      const s = d.slots.find((x) => !x.full);
      if (s) {
        first = { date: s.date, start: s.start, end: s.end };
        break;
      }
    }
    const accountKeys = new Set(saved.map((a) => `${norm(a.district)}|${norm(a.neighbourhood)}|${norm(a.street || a.line || "")}`));
    return {
      address,
      addresses: [...saved, ...local.filter((a) => !accountKeys.has(`${norm(a.district)}|${norm(a.neighbourhood)}|${norm(a.street)}`))],
      zone: z.zone,
      noService: z.noService,
      zoneFor,
      choose: (a) => {
        setAddress(a);
        write(KEY, a);
        if (!a.id) {
          const next = [a, ...local.filter((x) => x.key !== a.key && !(x.title === a.title && a.title !== "Diğer"))].slice(0, 5);
          setLocal(next);
          write(LIST, next);
        }
      },
      days,
      firstSlot: first,
      earliest: first ? `${relativeDay(first.date)} ${first.start}–${first.end}` : null,
      refreshDays,
      pickerOpen,
      pickerStart,
      openPicker: (then, start = "start") => {
        pending.current = then ?? null;
        setPickerStart(start);
        setPickerOpen(true);
      },
      closePicker: () => {
        pending.current = null;
        setPickerOpen(false);
      },
      finishPicker: () => {
        setPickerOpen(false);
        const f = pending.current;
        pending.current = null;
        // Run after the new address is in state.
        if (f) setTimeout(f, 0);
      },
    };
  }, [address, local, saved, days, pickerOpen, pickerStart, zoneFor, refreshDays]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
