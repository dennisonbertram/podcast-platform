import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-serif)", "Playfair Display", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        background: "#FFFFFF",
        foreground: "#1A1A1A",
        muted: "#6B7280",
        border: "#E5E7EB",
      },
      maxWidth: {
        content: "720px",
        page: "1080px",
      },
    },
  },
  plugins: [],
};
export default config;
