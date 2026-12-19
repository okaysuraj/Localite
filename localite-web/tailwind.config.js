import containerQueries from '@tailwindcss/container-queries';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#F2F4F3',
        'bg-subtle': '#E9EEEB',
        surface: '#FFFFFF',
        fg: '#19251F',
        'fg-muted': '#637168',
        'fg-faint': '#818C85',
        border: '#DAE2DC',
        accent: '#176B4B',
        'accent-hover': '#10543A',
        'accent-subtle': '#E5F1E9',
        error: '#B83232',
        'error-subtle': '#FAEAEA',
        blue: '#3168A1',
        'blue-subtle': '#EAF1F9',
        orange: '#A65B18',
        'orange-subtle': '#FAEEDF',
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        card: '1.375rem',
        btn: '0.875rem',
        input: '0.875rem',
      },
    },
  },
  plugins: [containerQueries],
};
