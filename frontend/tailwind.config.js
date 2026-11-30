/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: '#0b0d12',
        card: '#121722',
        accent: '#4f7cff',
        success: '#22c55e',
        danger: '#ef4444'
      },
      boxShadow: {
        soft: '0 10px 30px rgba(0,0,0,0.18)'
      },
      borderRadius: {
        xl2: '20px'
      }
    }
  },
  plugins: []
};
