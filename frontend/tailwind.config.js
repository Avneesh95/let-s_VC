/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#F4600F",
          dark: "#C2440A",
          light: "#FB8A3C",
          soft: "rgb(var(--color-brand-soft) / <alpha-value>)",
        },
        gold: {
          DEFAULT: "#F59E0B",
          light: "#FBBF24",
          dark: "#B45309",
        },
        accent: "#F4600F",
        danger: "rgb(var(--color-danger) / <alpha-value>)",
        success: "rgb(var(--color-success) / <alpha-value>)",
        warning: "rgb(var(--color-warning) / <alpha-value>)",
        callbg: "rgb(var(--color-call-bg) / <alpha-value>)",
        callsurface: "rgb(var(--color-call-surface) / <alpha-value>)",
        paper: "rgb(var(--color-paper) / <alpha-value>)",
        ink: "rgb(var(--color-ink) / <alpha-value>)",
        inkmuted: "rgb(var(--color-ink-muted) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        elevated: "rgb(var(--color-surface-elevated) / <alpha-value>)",
        muted: "rgb(var(--color-muted) / <alpha-value>)",
        line: "rgb(var(--color-line) / <alpha-value>)",
        chatbg: "rgb(var(--color-chatbg) / <alpha-value>)",
        bubbleOwn: "rgb(var(--color-bubble-own) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        display: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        serif: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        "2xl": "var(--radius-2xl)",
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        neon: "0 0 14px rgb(244 96 15 / 0.35), 0 0 2px rgb(244 96 15 / 0.65)",
        "neon-brand": "0 4px 20px rgb(244 96 15 / 0.35)",
        premium: "var(--shadow-md)",
        "premium-lg": "var(--shadow-lg)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #F4600F 0%, #D94E08 100%)",
      },
    },
  },
  plugins: [],
};
