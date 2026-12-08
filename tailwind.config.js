/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#dce7fe",
          200: "#c0d4fd",
          300: "#94b8fb",
          400: "#6191f7",
          500: "#3d6cf2",
          600: "#274de7",
          700: "#1f3ad4",
          800: "#2032ab",
          900: "#1f3087",
          950: "#172052",
        },
        accent: {
          50: "#f5f3ff",
          100: "#ede9fe",
          200: "#ddd6fe",
          300: "#c4b5fd",
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#7c3aed",
          700: "#6d28d9",
        },
      },
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "Noto Sans", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgb(16 42 / 0.08), 0 4px 16px -4px rgb(16 42 / 0.10)",
        pop: "0 8px 30px -6px rgb(16 42 / 0.22)",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: 0, transform: "translateY(10px)" }, "100%": { opacity: 1, transform: "translateY(0)" } },
        pulseSoft: { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.55 } },
      },
      animation: {
        fadeUp: "fadeUp .45s ease both",
        pulseSoft: "pulseSoft 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
