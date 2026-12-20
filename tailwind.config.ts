import type { Config } from "tailwindcss";

/**
 * The Melt Society design tokens.
 * cocoa/espresso = premium dark surfaces · cream = readable light surfaces
 * caramel = warmth · berry (strawberry pink) = the unexpected Gen-Z accent
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cocoa: { DEFAULT: "#351A16", 50: "#F7EDE8", 100: "#EAD3C8", 200: "#C9A091", 300: "#A06A55", 400: "#75432E", 500: "#5A3022", 600: "#462319", 700: "#351A16", 800: "#2A1512", 900: "#211411" },
        milk: "#75432E",
        espresso: "#211411",
        cream: { DEFAULT: "#FFF3E5", 50: "#FFFBF6", 100: "#FFF3E5", 200: "#F8E6D1", 300: "#EFD3B4" },
        caramel: { DEFAULT: "#C98245", light: "#E0A46E", dark: "#9E5F2C" },
        berry: { DEFAULT: "#F6A6B5", light: "#FBD0D8", dark: "#E07A90", deep: "#B54862" },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        hand: ["var(--font-hand)", "cursive"],
      },
      boxShadow: {
        melt: "0 18px 40px -18px rgba(33,20,17,.55)",
        glow: "0 0 0 6px rgba(246,166,181,.25)",
        card: "0 1px 0 rgba(53,26,22,.06), 0 12px 30px -16px rgba(53,26,22,.35)",
      },
      borderRadius: { blob: "42% 58% 55% 45% / 48% 42% 58% 52%" },
      keyframes: {
        floaty: { "0%,100%": { transform: "translateY(0) rotate(0deg)" }, "50%": { transform: "translateY(-14px) rotate(8deg)" } },
        drip: { "0%": { transform: "scaleY(0.2)", opacity: "0" }, "30%": { opacity: "1" }, "100%": { transform: "scaleY(1)", opacity: "1" } },
        wiggle: { "0%,100%": { transform: "rotate(-3deg)" }, "50%": { transform: "rotate(3deg)" } },
        bump: { "0%": { transform: "scale(1)" }, "40%": { transform: "scale(1.35)" }, "100%": { transform: "scale(1)" } },
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
        steam: { "0%": { transform: "translateY(0) scaleX(1)", opacity: "0" }, "30%": { opacity: ".55" }, "100%": { transform: "translateY(-60px) scaleX(1.4)", opacity: "0" } },
      },
      animation: {
        floaty: "floaty 7s ease-in-out infinite",
        wiggle: "wiggle 3s ease-in-out infinite",
        bump: "bump .45s ease-out",
        marquee: "marquee 28s linear infinite",
        steam: "steam 3.2s ease-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
