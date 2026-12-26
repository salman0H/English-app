/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Vazirmatn', 'system-ui', '-apple-system', 'sans-serif'],
        latin: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        forest: {
          50: '#F1F7F4',
          100: '#DCECE3',
          200: '#B8D9C7',
          300: '#89BFA3',
          400: '#559F7B',
          500: '#2D8A61',
          600: '#1F7A53',
          700: '#196143',
          800: '#154D36',
          900: '#103C2B',
          950: '#092319',
        },
        parchment: {
          50: '#FCFBF7',
          100: '#F7F4EB',
          200: '#EDE7D8',
          300: '#DFD6C0',
        },
        lamp: {
          glow: '#FCE6A9',
          warm: '#E8B85C',
          shade: '#1B3A2D',
        },
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
