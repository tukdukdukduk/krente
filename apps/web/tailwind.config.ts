import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#141414",
        paper: "#f7f5ef",
        line: "#ded9cd",
        accent: "#165c4a"
      }
    }
  },
  plugins: []
} satisfies Config;
