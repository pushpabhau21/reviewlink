import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        violet: { 50: "#f5f2ff", 100: "#ede6fc", 200: "#dccff8", 300: "#c2aaf1", 400: "#a285e7", 500: "#8b6bdc", 600: "#7754ce", 700: "#6541b8", 800: "#533593", 900: "#442d77" },
        ink: "#292337",
        muted: "#827c8c",
        canvas: "#f8f7fb",
        line: "#eeebf2",
      },
      fontFamily: { sans: ["Inter Variable", "sans-serif"], display: ["DM Sans Variable", "sans-serif"] },
      boxShadow: { card: "0 3px 16px -8px rgb(48 31 79 / 10%)", float: "0 18px 55px -15px rgb(63 43 97 / 16%)" },
      borderRadius: { "2.5xl": "20px" },
    },
  },
  plugins: [],
} satisfies Config;
