import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#2196F3",
          secondary: "#64B5F6",
          dark: "#1976D2",
          soft: "#E3F2FD",
        },
        surface: "#FFFFFF",
        background: "#F5F9FF",
        foreground: "#263445",
        muted: "#8291A5",
        border: "#E3EAF2",
      },
    },
  },
  plugins: [],
};

export default config;
