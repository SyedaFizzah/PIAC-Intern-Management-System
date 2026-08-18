/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        pia: {
          green: "#0A5C36",
          greenDark: "#06432A",
          greenLight: "#137A47",
          gold: "#A6873C",
          goldLight: "#C9A857",
          cream: "#F5F0E6",
          tint: "#EAF2EC",
          ink: "#12261C",
        },
      },
      fontFamily: {
        sans: ["Poppins", "Segoe UI", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(18,38,28,0.04), 0 8px 24px -12px rgba(10,92,54,0.18)",
        card: "0 1px 3px rgba(18,38,28,0.06), 0 12px 32px -16px rgba(10,92,54,0.22)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      backgroundImage: {
        "pia-glow":
          "radial-gradient(1200px 400px at 15% -10%, rgba(166,135,60,0.16), transparent), radial-gradient(1000px 380px at 100% 0%, rgba(10,92,54,0.10), transparent)",
      },
    },
  },
  plugins: [],
};
