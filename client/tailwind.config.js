/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0A0E17',
        surface: '#111827',
        surface2: '#161F2E',
        border: '#1F2937',
        accent: '#22D3EE',
        'accent-alt': '#F59E0B',
        success: '#10B981',
        danger: '#EF4444',
        'text-primary': '#F1F5F9',
        'text-muted': '#64748B',
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        ui: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(34, 211, 238, 0.25)',
        'glow-amber': '0 0 24px rgba(245, 158, 11, 0.25)',
      },
      keyframes: {
        pulseDot: {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.35 },
        },
        scan: {
          '0%': { backgroundPosition: '0% 0%' },
          '100%': { backgroundPosition: '200% 0%' },
        },
      },
      animation: {
        pulseDot: 'pulseDot 1.6s ease-in-out infinite',
        scan: 'scan 3s linear infinite',
      },
    },
  },
  plugins: [],
};
