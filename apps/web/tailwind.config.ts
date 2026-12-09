import type { Config } from 'tailwindcss';
import { skeleton } from '@tailwindcss/typography';

export default {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        cream: '#faf7f0',
        denim: '#2c4a6e',
        accent: '#3b82f6',
      },
      fontFamily: {
        display: ['"Inter"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
      },
    },
  },
  plugins: [skeleton],
} satisfies Config;
