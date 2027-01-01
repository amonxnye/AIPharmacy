import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // House style uses warm neutrals. Mapping `gray` to Tailwind's stone
        // scale makes every existing gray-* class warm without touching pages.
        gray: colors.stone,
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      transitionDelay: {
        "75": "75ms",
      },
      animationDelay: {
        "75": "75ms",
      },
    },
  },
  plugins: [],
};

export default config;
