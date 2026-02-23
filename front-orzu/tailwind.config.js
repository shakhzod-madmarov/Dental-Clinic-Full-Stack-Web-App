/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#277fc8",
        secondary: "#55318c",
        thirdary: "#dd1568",
        white: "#ffffff",
        black: "#000000",
        grayLight: "#f5f5f5",
        grayDark: "#333333",
      },
    },
  },
  plugins: [],
};
