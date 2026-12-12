/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#030806",
        surface: "#0B1510",
        "surface-2": "#101D16",
        line: "#1E3629",
        brand: { DEFAULT: "#22F58A", hover: "#4DFFA3", dark: "#0E8F4F" },
        ink: "#EEF5F0",
        muted: "#8DA699",
        danger: "#F87171",
        warn: "#FBBF24",
        cat: {
          concert: "#F472B6",
          conference: "#60A5FA",
          sports: "#4ADE80",
          theatre: "#FB923C",
        },
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      boxShadow: { glow: "0 0 24px rgba(34,245,138,0.25)" },
    },
  },
  plugins: [],
};