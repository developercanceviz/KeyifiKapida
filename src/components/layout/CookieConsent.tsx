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
export function CookieConsent({ gaId }: { gaId: string }) {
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
      {choice === "accepted" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)},{anonymize_ip:true});`}
          </Script>
        </>
      )}
      {open && (
        <div role="dialog" aria-modal="false" aria-labelledby="cookie-title" className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-2xl rounded-card border border-line bg-white p-5 shadow-card sm:inset-x-6">
          <h2 id="cookie-title" className="font-display text-xl text-forest-900">
            Çerez tercihleri
          </h2>
          <p className="mt-2 text-sm text-ink-900">
            Sitenin çalışması için gerekli çerezler (oturum, sepet) her zaman kullanılır. Ziyaret istatistikleri için analiz çerezlerini (Google Analytics) yalnızca onay verirseniz kullanırız. Ayrıntılar:{" "}
            <Link href="/yasal/cerez-politikasi" className="font-semibold text-forest-900 underline underline-offset-4">
              Çerez Politikası
            </Link>
            .
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => decide("accepted")} className="btn-primary min-h-[44px]">
              Kabul et
            </button>
            <button type="button" onClick={() => decide("rejected")} className="btn-secondary min-h-[44px]">
              Reddet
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
