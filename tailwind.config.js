/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1e3a5f',
        secondary: '#2d6a4f',
        accent: '#e85d04',
        info: '#4a90a4',
        dark: '#0f2744',
      },
    },
  },
  plugins: [],
}
