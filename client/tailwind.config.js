/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        // Dark theme premium palette (glassmorphism/cyberpunk-ish slate)
        space: {
          950: '#030712', // deep space
          900: '#0b0f19', // card background dark
          800: '#1e293b', // border/divider dark
          700: '#334155',
          200: '#cbd5e1',
          100: '#f1f5f9'
        },
        cyber: {
          purple: '#8b5cf6', // Indigo/purple primary
          pink: '#ec4899',   // accent pink
          cyan: '#06b6d4',   // cyan for unblocked/review
          green: '#10b981',  // success emerald
          yellow: '#f59e0b'  // amber for warnings/blockers
        }
      },
      boxShadow: {
        'glow-purple': '0 0 15px rgba(139, 92, 246, 0.15)',
        'glow-pink': '0 0 15px rgba(236, 72, 153, 0.15)',
        'glow-green': '0 0 15px rgba(16, 185, 129, 0.15)',
        'glow-yellow': '0 0 15px rgba(245, 158, 11, 0.15)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite alternate'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(15px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        glowPulse: {
          '0%': { boxShadow: '0 0 5px rgba(139, 92, 246, 0.1)' },
          '100%': { boxShadow: '0 0 20px rgba(139, 92, 246, 0.3)' }
        }
      }
    },
  },
  plugins: [],
}
