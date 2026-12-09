/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  // タッチ端末ではタップ後に hover: の色が残るため、hover できる端末でのみ有効にする
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: ['./index.html', './src/**/*.{vue,ts}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"M PLUS Rounded 1c"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
