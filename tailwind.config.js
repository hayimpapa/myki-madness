/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        tram: {
          green: '#006a4e',
          yellow: '#f4d000',
        },
      },
      fontFamily: {
        rounded: ['"Baloo 2"', 'system-ui', 'Avenir', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
