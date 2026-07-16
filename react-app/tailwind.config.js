/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#f7f8f5',
        shell: '#101a15',
        panel: '#ffffff',
        panel2: '#eef2ee',
        ink: '#17211b',
        muted: '#657167',
        line: '#d8e0d6',
        green: '#12805c',
        greenSoft: '#dff4ec',
        red: '#c43d3d',
        redSoft: '#fae5e2',
        amber: '#a96908',
        amberSoft: '#fff1cf',
        blue: '#2563a9',
        blueSoft: '#e5eefb',
        violet: '#6f54b5',
      },
      boxShadow: {
        panel: '0 12px 30px rgba(23, 33, 27, 0.08)',
        soft: '0 4px 14px rgba(23, 33, 27, 0.06)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      keyframes: {
        ticker: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        ticker: 'ticker 140s linear infinite',
      },
    },
  },
  plugins: [],
}
