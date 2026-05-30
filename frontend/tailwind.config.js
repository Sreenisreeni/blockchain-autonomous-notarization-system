/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        'neon-blue':   '#00d4ff',
        'neon-cyan':   '#00ffea',
        'neon-green':  '#00ff88',
        'neon-purple': '#7c3aed',
        'neon-red':    '#ff2d55',
        'bg-primary':  '#030712',
        'bg-secondary':'#0a0f1e',
        'bg-card':     'rgba(10,18,40,0.7)',
      },
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        rajdhani: ['Rajdhani', 'sans-serif'],
        mono:     ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'glow':       'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%':   { boxShadow: '0 0 5px #00d4ff33' },
          '100%': { boxShadow: '0 0 25px #00d4ff88, 0 0 50px #00d4ff33' },
        }
      }
    },
  },
  plugins: [],
};
