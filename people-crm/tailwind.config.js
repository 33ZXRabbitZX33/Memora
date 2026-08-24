/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#05070A",        // nền chính, đen ánh xanh
        panel: "#0B0F16",       // panel/card
        panel2: "#111826",
        cyan: "#2FE8D6",        // accent chính
        magenta: "#FF2E88",     // accent phụ, dùng ít
        dim: "#5C7480",         // text mờ/label
        fog: "#D7E4E8",         // text chính
      },
      fontFamily: {
        display: ["var(--font-grotesk)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jbmono)", "monospace"],
      },
    },
  },
  plugins: [],
};
