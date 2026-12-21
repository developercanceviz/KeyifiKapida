"use client";

import { Plus, Trash2 } from "lucide-react";
import { TextArea, TextInput, btn } from "./ui";

export type Section = { heading: string; body: string[] };

/** Trims and drops empty sections. A section may have no heading (e.g. a pasted full text). */
export const cleanSections = (l: Section[]) =>
  l.map((s) => ({ heading: s.heading.trim(), body: s.body.map((b) => b.trim()).filter(Boolean) })).filter((s) => s.body.length);

export function SectionsEditor({ value, onChange }: { value: Section[]; onChange: (v: Section[]) => void }) {
  return (
    <>
      <div className="mt-4 space-y-4">
        {value.map((s, i) => (
          <div key={i} className="rounded-lg border border-line p-3">
            <div className="flex gap-2">
              <TextInput
                value={s.heading}
                placeholder="Bölüm başlığı (isteğe bağlı)"
                aria-label={`Bölüm ${i + 1} başlık`}
                onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)))}
              />
              <button type="button" className={`${btn.ghost} text-error`} aria-label={`Bölüm ${i + 1} sil`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <TextArea
              className="mt-2"
              rows={8}
              value={s.body.join("\n\n")}
              placeholder="Metni buraya yapıştırın. Paragraflar arasında boş satır bırakın."
              aria-label={`Bölüm ${i + 1} metin`}
              onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, body: e.target.value.split(/\n\s*\n/) } : x)))}
            />
          </div>
        ))}
      </div>
      <button type="button" className={`${btn.secondary} mt-3`} onClick={() => onChange([...value, { heading: "", body: [""] }])}>
        <Plus className="h-4 w-4" /> Bölüm ekle
      </button>
    </>
  );
}
