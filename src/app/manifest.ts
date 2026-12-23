import type { MetadataRoute } from "next";

/** "Add to home screen" on phones: name, colours and the shop's badge icons. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Keyfi Kapıda | Keyf-i Kuruyemiş – Konya",
    short_name: "Keyfi Kapıda",
    description: "Konya’da kuruyemiş, kahve, lokum, baharat ve çikolata; kapınıza teslim.",
    start_url: "/",
    display: "standalone",
    background_color: "#0F2A22",
    theme_color: "#0F2A22",
    lang: "tr",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
