/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    // The old look's layouts and pages (until the redesign ships).
    "./src/legacy/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Direction A: names for the CSS variables in globals.css, so they follow the theme.
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        raised: 'var(--raised)',
        hover: 'var(--hover)',
        line: {
          DEFAULT: 'var(--line)',
          strong: 'var(--line-strong)',
        },
        text: {
          DEFAULT: 'var(--text)',
          2: 'var(--text-2)',
          3: 'var(--text-3)',
        },
        tile: {
          DEFAULT: 'var(--tile)',
          text: 'var(--tile-text)',
        },
        done: 'var(--done)',
        danger: 'var(--danger)',
        focus: 'var(--focus)',
        // The old scales stay for pages not yet redesigned (teacher, admin, ...).
        primary: {
          DEFAULT: 'var(--primary-bg)',
          fg: 'var(--primary-fg)',
          hover: 'var(--primary-hover)',
          50: '#f7fafc',
          100: '#e2e8f0',
          200: '#cbd5e0',
          300: '#a0aec0',
          400: '#718096',
          500: '#4a5568',
          600: '#2d3748',
          700: '#1a365d',
          800: '#102c57',
          900: '#0a1628',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          fill: 'var(--accent-fill)',
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
        },
        gray: {
          50: '#fafafa',
          100: '#f7fafc',
          200: '#edf2f7',
          300: '#e2e8f0',
          400: '#cbd5e0',
          500: '#a0aec0',
          600: '#718096',
          700: '#4a5568',
          800: '#2d3748',
          900: '#1a202c',
        },
        success: {
          600: '#38a169',
        },
        warning: {
          600: '#d69e2e',
        },
        error: {
          600: '#e53e3e',
        },
      },
      // Inter in the redesign (self-hosted, @fontsource-variable/inter); the old names map to it
      // too. The old look sets these variables to its own fonts (globals.css, data-look="old").
      fontFamily: {
        sans: ['var(--font-sans)'],
        poppins: ['var(--font-poppins)'],
        montserrat: ['var(--font-montserrat)'],
      },
      spacing: {
        '0.128': '0.128rem',
        '4.5': '4.5rem',
        '18': '4.5rem',
        '22': '5.5rem',
        '88': '22rem',
        '112': '28rem',
        '128': '32rem',
      },
      screens: {
        'xs': '475px',
        '3xl': '1920px',
      },
      borderRadius: {
        // Direction A: 4 badges, 6 controls, 8 media and menus.
        badge: '4px',
        control: '6px',
        media: '8px',
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'card': '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        'card-hover': '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        'inner-sm': 'inset 0 1px 2px 0 rgba(0, 0, 0, 0.05)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(1rem)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-1rem)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      transitionDuration: {
        '400': '400ms',
        '600': '600ms',
      },
      zIndex: {
        '60': '60',
        '70': '70',
        '80': '80',
        '90': '90',
        '100': '100',
      },
    },
    borderWidth: {
      1: "1px",
      1.5: "1.5px",
    },
  },
  plugins: [],
};
