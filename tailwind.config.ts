import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Royal Heritage brand colours (from invoice)
        navy: {
          50:  "#eef1f7",
          100: "#d4daea",
          200: "#a8b3d3",
          300: "#7a8cbc",
          400: "#4f67a6",
          500: "#1B2D6B", // primary navy
          600: "#172660",
          700: "#121d50",
          800: "#0d143f",
          900: "#080b2c",
          DEFAULT: "#1B2D6B",
        },
        gold: {
          50:  "#fef9ec",
          100: "#fdf0cc",
          200: "#fbe09a",
          300: "#f8cc62",
          400: "#f5b933",
          500: "#D4A017", // primary gold
          600: "#b88912",
          700: "#96700d",
          800: "#74570a",
          900: "#523d07",
          DEFAULT: "#D4A017",
        },
        cream: "#FAF6F0",
      },
      fontFamily: {
        serif:  ["var(--font-playfair)", "Georgia", "serif"],
        sans:   ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        lg: "0.5rem",
        md: "calc(0.5rem - 2px)",
        sm: "calc(0.5rem - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to:   { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to:   { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up":   "accordion-up 0.2s ease-out",
        "fade-in":        "fade-in 0.3s ease-out",
      },
    },
  },
  plugins: [animate],
};

export default config;
