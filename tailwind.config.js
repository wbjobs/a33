/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          50: '#fdf8e7',
          100: '#faefc4',
          200: '#f5df88',
          300: '#efc94c',
          400: '#e9b44c',
          500: '#d49a2e',
          600: '#b97a24',
          700: '#965c1f',
          800: '#7b4b20',
          900: '#6a3f1f',
        },
        accent: {
          50: '#fdf2f4',
          100: '#fce7ea',
          200: '#f9c9d3',
          300: '#f39baa',
          400: '#e9607b',
          500: '#b83b5e',
          600: '#a33050',
          700: '#882843',
          800: '#72243b',
          900: '#622237',
        },
        dark: {
          50: '#f5f5f7',
          100: '#e5e5eb',
          200: '#c9c9d7',
          300: '#a2a2ba',
          400: '#747496',
          500: '#1a1a2e',
          600: '#16213e',
          700: '#0f0f23',
          800: '#0a0a17',
          900: '#05050c',
        },
      },
    },
  },
  plugins: [],
};
