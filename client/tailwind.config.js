/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1c2530",
        muted: "#5d6b7a",
        line: "#dfe4ea",
        paper: "#f6f7f9",
        accent: { DEFAULT: "#0f6e66", dark: "#0b5650", soft: "#e3f1ef" },
      },
    },
  },
  plugins: [],
};
