/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        maroon: {
          50: '#fdf3f4',
          100: '#fbe7ea',
          200: '#f7d3d8',
          300: '#f0b2bd',
          400: '#e38497',
          500: '#ce516e',
          600: '#b73756',
          700: '#9a2743',
          800: '#802139',
          900: '#6b1d31',
          950: '#3c0a16', // Deep luxury maroon
        },
        gold: {
          50: '#faf8f0',
          100: '#f3eede',
          200: '#e7dcbc',
          300: '#d6c290',
          400: '#c2a364',
          500: '#b28945', // Silk metallic gold
          600: '#9d7139',
          700: '#82562f',
          800: '#6a452a',
          900: '#563825',
          950: '#2f1c11',
        },
        cream: {
          50: '#fdfcf7',
          100: '#faf7ed',
          200: '#f2edd6',
          300: '#e3d9b4',
          400: '#cfbc8b',
          500: '#b89c62',
        }
      },
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
        serif: ['Playfair Display', 'serif'],
      }
    },
  },
  plugins: [],
}
