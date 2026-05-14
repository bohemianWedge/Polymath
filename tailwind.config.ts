import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        bg: "#FAF8F5",
        surface: "#FFFFFF",
        surface2: "#F4F1EC",
        ink: "#1A1A1A",
        muted: "#6E6A63",
        line: "#E8E3DA",
        line2: "#EFEAE1",
        accent: {
          DEFAULT: "#D85A30",
          soft: "#FBEDE4",
        },
        ok: "#16A34A",
        warn: "#D97706",
        danger: "#DC2626",
      },
      boxShadow: {
        soft: "0 1px 0 rgba(20,20,20,0.04), 0 6px 24px -12px rgba(20,20,20,0.10)",
        ring: "0 0 0 4px rgba(216,90,48,0.12)",
        panel: "-12px 0 40px -12px rgba(20,20,20,0.18)",
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1rem",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 380ms ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
