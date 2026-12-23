import type { Config } from "tailwindcss";

// Tokens from the Keyfi Kapıda design system (stitchupdateddesign, Dec 2026).
const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Keyfi Kapıda quick-shopping system (stitchupdateddesign): forest green, gold, cream.
        forest: { 950: "#0F2A22", 900: "#163A2F", 800: "#1F4A3C" },
        gold: { 600: "#9A5B1E", 400: "#E2A33A", 200: "#F5E2BC" },
        cream: { 50: "#FBF7EF", 100: "#F4F0E8" },
        ink: { 900: "#1F1A14", 600: "#6B6258" },
        line: "#E6E2DA",
        // Red only for old prices and sale markings (and form errors).
        error: "#BA1A1A",
        sale: "#BA1A1A",
        success: "#236746",
      },
      fontFamily: {
        sans: ["var(--font-instrument)", "Arial", "sans-serif"],
        display: ["var(--font-wix)", "var(--font-instrument)", "Arial", "sans-serif"],
      },
      maxWidth: { content: "1280px", prose: "68ch" },
      borderRadius: { card: "12px", panel: "16px" },
      boxShadow: {
        card: "0 6px 20px rgba(15,42,34,.08)",
        lift: "0 2px 8px rgba(15,42,34,.18)",
      },
      transitionDuration: { DEFAULT: "200ms" },
    },
  },
  plugins: [],
};
export default config;
