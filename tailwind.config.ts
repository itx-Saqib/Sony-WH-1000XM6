import type { Config } from "tailwindcss";

export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#050505",
        surface: "#0A0A0C",
        sonyBlue: "#0050FF",
        sonyCyan: "#00D6FF",
      },
      fontFamily: {
        sans: ['"Inter"', '"SF Pro Display"', "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
