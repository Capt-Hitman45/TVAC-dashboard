module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  safelist: [
    { pattern: /(bg|text|border)-(red|green|blue|yellow|purple|indigo|gray|slate|emerald|amber)-(100|200|300|400|500|600|700|800|900)/ },
    "hidden",
    "block",
    "flex",
    "grid",
    "absolute",
    "relative",
    "fixed",
    "inset-0",
    "z-50",
    "opacity-0",
    "opacity-100",
    "scale-95",
    "scale-100",
  ],
  theme: {
    extend: {
      animation: {
        'pulse': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin': 'spin 1s linear infinite',
      },
      backdropBlur: {
        'xs': '2px',
      }
    },
  },
  plugins: [],
  // Add this for Docker compatibility
  corePlugins: {
    preflight: true,
  }
}