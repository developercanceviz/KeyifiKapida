import type { Config } from "tailwindcss";

// Tokens from the Keyf-i Kuruyemiş design system v1.1 (Artisanal Boutique).
const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        forest: { 950: "#071F1A", 900: "#10372E", 800: "#1B4A3A" },
        gold: { 600: "#AA791D", 400: "#D8AE4A", 200: "#F0DBA2" },
        cream: { 50: "#FCF9F1", 100: "#F5EEDC" },
        ink: { 900: "#19241F", 600: "#53625A" },
        line: "#DEDCD1",
        error: "#A2342B",
        success: "#236746",
      },
      fontFamily: {
        sans: ["var(--font-manrope)", "Arial", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      maxWidth: { content: "1280px", prose: "68ch" },
      borderRadius: { card: "12px", panel: "16px" },
      boxShadow: {
        card: "0 8px 28px rgba(7,31,26,.08)",
      },
      transitionDuration: { DEFAULT: "200ms" },
    },
  },
  plugins: [],
};
export default config;
