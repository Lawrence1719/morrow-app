/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#f5f2eb',       // Cream/Aged paper background
          text: '#4a3e2e',     // Charcoal/Dark sepia text
          gold: '#c9a96e',     // Aged Gold accent
          nightBg: '#0b0f19',  // Dark blue background
          nightText: '#eae6db',// Cream text for night
          nightAccent: '#e3d3b4', // Soft gold night accent
        },
        mood: {
          happy: '#c9a96e',
          sad: '#64748b',
          peaceful: '#7d9373',
          anxious: '#b87c7c',
          dreamy: '#9c89a4',
          angry: '#b55347',
          excited: '#d19e45',
          lonely: '#5b8e96',
        }
      },
      fontFamily: {
        mono: ['monospace'],
      }
    },
  },
  plugins: [],
}
