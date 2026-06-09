/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          500: '#3B82F6',
          600: '#1D4ED8',
          700: '#1F4E79',
          800: '#1E3A5F',
          900: '#162A44',
          DEFAULT: '#1F4E79',
        },
        accent: {
          DEFAULT: '#0F8B7E',
          light: '#14B8A6',
          dark: '#0D7A6E',
        },
        estado: {
          activo:       '#1F9D57',
          inactivo:     '#8A98A6',
          reparacion:   '#D08114',
        },
        prioridad: {
          critica: '#D24B4B',
          alta:    '#E08534',
          media:   '#3F87C4',
          baja:    '#7B8EA0',
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans:    ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono:    ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
