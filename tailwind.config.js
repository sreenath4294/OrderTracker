/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#10232F',
        cold: {
          DEFAULT: '#0B3954',
          dark: '#082A3E',
          light: '#1A5276',
        },
        frost: '#EEF4F7',
        rime: '#C9D8E1',
        glacier: '#1F8A9E',
      },
      fontFamily: {
        sans: [
          'Barlow',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
    },
  },
  plugins: [],
};
