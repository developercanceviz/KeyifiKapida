"use client";

import Link from "next/link";
import { CloudOff, RefreshCw } from "lucide-react";
import { StatePanel } from "@/components/ui/StatePanel";

/** Catalog / page load failure with a working retry. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <StatePanel as="h1" role="alert" icon={CloudOff} title="İçerik yüklenemedi" text="Bir sorun oluştu. Lütfen yeniden deneyin.">
      <button type="button" onClick={reset} className="btn-primary">
        <RefreshCw aria-hidden="true" className="h-4 w-4" />
        Tekrar Dene
      </button>
      <Link href="/" className="btn-secondary">
        Ana Sayfaya Dön
      </Link>
    </StatePanel>
  );
}
