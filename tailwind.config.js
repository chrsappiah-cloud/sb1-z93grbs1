/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Core dark surfaces
        obsidian: '#0a0b0f',
        graphite: {
          DEFAULT: '#111318',
          50: '#1c1f28',
          100: '#161920',
          200: '#111318',
          300: '#0d0f14',
          400: '#090b0f',
        },
        steel: {
          DEFAULT: '#1e2333',
          50: '#2a3044',
          100: '#232840',
          200: '#1e2333',
          300: '#191e2c',
          400: '#141825',
        },
        // Chrome / metallic
        chrome: {
          DEFAULT: '#c8d6e5',
          50: '#f0f4f8',
          100: '#dce6f0',
          200: '#c8d6e5',
          300: '#a8bdd4',
          400: '#88a4c3',
          500: '#6888a8',
          600: '#4e6e8e',
          muted: '#8899b0',
        },
        // Cyan accent (primary actions)
        cyan: {
          DEFAULT: '#00d4ff',
          50: 'rgba(0,212,255,0.08)',
          100: 'rgba(0,212,255,0.15)',
          200: 'rgba(0,212,255,0.25)',
          300: '#00b8de',
          400: '#009cbe',
          500: '#00d4ff',
          600: '#00b8de',
          glow: 'rgba(0,212,255,0.4)',
        },
        // Violet accent (AI features)
        violet: {
          DEFAULT: '#a855f7',
          glow: 'rgba(168,85,247,0.4)',
          50: 'rgba(168,85,247,0.08)',
          100: 'rgba(168,85,247,0.15)',
        },
        // Amber (monetization)
        gold: {
          DEFAULT: '#f59e0b',
          glow: 'rgba(245,158,11,0.4)',
          50: 'rgba(245,158,11,0.08)',
        },
        // Status
        success: '#10b981',
        warning: '#f59e0b',
        danger: '#ef4444',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'chrome-gradient': 'linear-gradient(135deg, #2a3044 0%, #1a1f2e 50%, #141825 100%)',
        'cyber-gradient': 'linear-gradient(135deg, #0a0b0f 0%, #111827 100%)',
        'glow-cyan': 'radial-gradient(ellipse at center, rgba(0,212,255,0.15) 0%, transparent 70%)',
        'glow-violet': 'radial-gradient(ellipse at center, rgba(168,85,247,0.12) 0%, transparent 70%)',
        'metallic-card': 'linear-gradient(145deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
        'hero-bg': 'linear-gradient(160deg, #0a0b0f 0%, #0f1420 40%, #0a0e1a 100%)',
        'sidebar-bg': 'linear-gradient(180deg, #0e1118 0%, #0a0b0f 100%)',
      },
      boxShadow: {
        'glass': '0 4px 24px 0 rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)',
        'glass-lg': '0 8px 40px 0 rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.07)',
        'glass-xl': '0 20px 60px 0 rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.08)',
        'cyan-glow': '0 0 20px rgba(0,212,255,0.3), 0 0 40px rgba(0,212,255,0.1)',
        'cyan-sm': '0 0 12px rgba(0,212,255,0.25)',
        'violet-glow': '0 0 20px rgba(168,85,247,0.3)',
        'chrome-inset': 'inset 0 1px 0 rgba(255,255,255,0.1), inset 0 -1px 0 rgba(0,0,0,0.3)',
        'card': '0 2px 16px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)',
        'card-hover': '0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,212,255,0.15), inset 0 1px 0 rgba(255,255,255,0.07)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      backdropBlur: {
        xs: '4px',
        glass: '20px',
        heavy: '40px',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'waveform': 'waveform 1.2s ease-in-out infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
        'float': 'float 6s ease-in-out infinite',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
      },
      keyframes: {
        waveform: {
          '0%, 100%': { transform: 'scaleY(0.3)' },
          '50%': { transform: 'scaleY(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        glowPulse: {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
