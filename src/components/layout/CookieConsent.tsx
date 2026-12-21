"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useState } from "react";

const KEY = "kk_consent_v1";
const EVENT = "kk-consent-open";
type Choice = "accepted" | "rejected";

const read = (): Choice | null => {
  try {
    const v = localStorage.getItem(KEY);
    return v === "accepted" || v === "rejected" ? v : null;
  } catch {
    return null;
  }
};

/**
 * Cookie banner. Rendered only when an analytics id is configured; the analytics
 * script is not loaded at all until the visitor accepts. Essential cookies
 * (login, cart) need no consent.
 */
/** Shown on every first visit (as in the theme). Analytics loads only after "Tümünü kabul et", and only if a GA id is set. */
export function CookieConsent({ gaId }: { gaId: string | null }) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const c = read();
    setChoice(c);
    setOpen(c === null);
    const reopen = () => setOpen(true);
    window.addEventListener(EVENT, reopen);
    return () => window.removeEventListener(EVENT, reopen);
  }, []);

  const decide = (c: Choice) => {
    try {
      localStorage.setItem(KEY, c);
    } catch {}
    if (c === "rejected" && choice === "accepted") {
      // Remove analytics cookies set earlier, then reload without the script.
      document.cookie.split(";").forEach((ck) => {
        const name = ck.split("=")[0].trim();
        if (name.startsWith("_ga")) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${location.hostname.replace(/^www\./, "")}`;
        if (name.startsWith("_ga")) document.cookie = `${name}=; Max-Age=0; path=/`;
      });
      localStorage.setItem(KEY, c);
      location.reload();
      return;
    }
    setChoice(c);
    setOpen(false);
  };

  return (
    <>
      {choice === "accepted" && gaId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)},{anonymize_ip:true});`}
          </Script>
        </>
      )}
      {open && (
        <div role="region" aria-labelledby="cookie-title" className="fixed inset-x-4 bottom-[76px] z-[30] mx-auto max-w-[640px] rounded-2xl bg-white p-4 text-[15px] shadow-[0_10px_30px_#0005] md:bottom-4">
          <h2 id="cookie-title" className="font-bold text-ink-900">
            Çerezler
          </h2>
          <p className="mt-1 text-ink-900">
            Site için gerekli çerezleri kullanırız. Ölçüm çerezleri yalnızca izin verirseniz çalışır.{" "}
            <Link href="/yasal/cerez-politikasi" className="underline underline-offset-2">
              Çerez Politikası
            </Link>
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button type="button" onClick={() => decide("rejected")} className="min-h-[44px] flex-1 rounded-[10px] border border-forest-900 px-3 font-bold text-forest-900">
              Sadece gerekli
            </button>
            <button type="button" onClick={() => decide("accepted")} className="min-h-[44px] flex-1 rounded-[10px] border border-forest-950 bg-forest-950 px-3 font-bold text-white">
              Tümünü kabul et
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function CookieSettingsLink() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(EVENT))}
      className="inline-flex min-h-[40px] items-center text-sm text-cream-100/90 underline-offset-4 hover:text-white hover:underline"
    >
      Çerez tercihleri
    </button>
  );
}
