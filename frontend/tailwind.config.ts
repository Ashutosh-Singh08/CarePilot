import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "var(--cp-bg, #FAFBFA)",
        surface: "var(--cp-surface, #FFFFFF)",
        primary: {
          DEFAULT: "var(--cp-primary, #087F73)",
          dark: "var(--cp-primary-dark, #065F56)",
        },
        text: {
          DEFAULT: "var(--cp-text, #142126)",
          secondary: "var(--cp-text-secondary, #53636A)",
        },
        "teal-light": "var(--cp-teal-light, #E8F5F1)",
        border: "var(--cp-border, #DDE6E3)",
        red: {
          DEFAULT: "#B42318",
          soft: "#FEF3F2",
          border: "#FECDCA",
        },
        amber: {
          DEFAULT: "#975A00",
          soft: "#FFFAEB",
          border: "#FEDF89",
        },
        green: {
          DEFAULT: "#16734A",
          soft: "#ECFDF3",
          border: "#ABEFC6",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "Manrope",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      borderRadius: {
        lg: "0.75rem",
        xl: "1rem",
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(20, 33, 38, 0.04)",
        card: "0 2px 8px -2px rgba(20, 33, 38, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
