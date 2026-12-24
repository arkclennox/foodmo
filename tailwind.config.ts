import type { Config } from 'tailwindcss';
import typography from '@tailwindcss/typography';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,js,jsx,md,mdx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#01083C',
          50: '#EEF0F9',
          100: '#D9DDEF',
          200: '#AEB5D9',
          300: '#828CC2',
          400: '#5763AC',
          500: '#2C3A95',
          600: '#1F2B75',
          700: '#141C56',
          800: '#0A1038',
          900: '#01083C',
        },
        soft: '#F5F6FA',
        border: '#E1E4EE',
        redup: '#555B7D',
        garis: '#E1E4EE',
        lembut: '#F5F6FA',
        chip: '#E9EBF2',
        aksen: '#D23C0C',
      },
      fontFamily: {
        sans: ['var(--font-barlow)', 'Arial', 'sans-serif'],
        judul: ['var(--font-barlow-condensed)', 'Arial Narrow', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        beranda: ['clamp(58px, 9.8vw, 140px)', { lineHeight: '0.92', letterSpacing: '-0.015em' }],
        judul1: ['clamp(58px, 7.84vw, 112px)', { lineHeight: '0.92', letterSpacing: '-0.015em' }],
        judul2: ['clamp(37px, 3.84vw, 53px)', { lineHeight: '1.01', letterSpacing: '-0.008em' }],
        judul3: ['28px', { lineHeight: '1.25', letterSpacing: '-0.008em' }],
      },
      // 1312px of content plus the 20px gutters: Tailwind counts padding in the width.
      maxWidth: { wadah: '1352px' },
      spacing: { bagian: 'clamp(72px, 8vw, 120px)' },
    },
  },
  plugins: [typography],
};

export default config;
