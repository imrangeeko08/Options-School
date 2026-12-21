/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,jsx}',
    './src/components/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        surface: '#ffffff',
        canvas: '#f8fafc',
        ink: '#0f172a',
        muted: '#64748b',
        brand: '#2563eb',
      },
    },
  },
  plugins: [],
};
