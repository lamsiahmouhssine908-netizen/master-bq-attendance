import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-poppins)", "system-ui", "sans-serif"],
      },
      colors: {
        obsidian: {
          950: "#07070A",
          900: "#0B0B0F",
          850: "#101016",
          800: "#15151D",
          700: "#1D1D28",
        },
      },
      boxShadow: {
        "blue-glow": "0 0 24px -4px rgba(37, 99, 235, 0.55)",
        "blue-pill": "inset -2px 0 0 0 #3B82F6, 0 0 20px -6px rgba(37, 99, 235, 0.45)",
      },
    },
  },
  plugins: [],
};
export default config;
