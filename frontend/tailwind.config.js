/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // User provided brand colors mapped as CSS variables
        primary: "var(--color-primary)",
        accent: "var(--color-accent)",
        surface: "var(--color-surface)",
        text: "var(--color-text)",
        
        // Pastel Futurism support colors
        pastel: {
          lavender: "#E5DEFF",
          sky: "#E0F2FE",
          blush: "#FCE7F3",
          mint: "#ECFDF5",
          sand: "#FEF3C7",
        }
      },
      fontFamily: {
        // Outfit/Plus Jakarta Sans for body, Fredoka for playful Grotesk headings
        sans: ["'Plus Jakarta Sans'", "sans-serif"],
        display: ["'Fredoka'", "sans-serif"],
      },
      borderRadius: {
        'bezel-outer': '2rem',
        'bezel-inner': 'calc(2rem - 0.375rem)',
        'bezel-outer-lg': '2.5rem',
        'bezel-inner-lg': 'calc(2.5rem - 0.5rem)',
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.8s cubic-bezier(0.32, 0.72, 0, 1) forwards',
        'float-slow': 'floatSlow 6s ease-in-out infinite',
        'float-medium': 'floatMedium 4s ease-in-out infinite',
        'pulse-subtle': 'pulseSubtle 3s ease-in-out infinite',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(1.5rem)', filter: 'blur(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)', filter: 'blur(0)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-15px)' },
        },
        floatMedium: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-10px) rotate(1deg)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.85' },
        }
      },
      transitionTimingFunction: {
        'fluid': 'cubic-bezier(0.32, 0.72, 0, 1)',
      }
    },
  },
  plugins: [],
}
