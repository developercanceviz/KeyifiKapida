"use client";

import { Printer } from "lucide-react";
import { btn } from "./ui";

export function PrintButton({ label = "Yazdır" }: { label?: string }) {
  return (
    <button type="button" className={btn.secondary} onClick={() => window.print()}>
      <Printer className="h-4 w-4" /> {label}
    </button>
  );
}
