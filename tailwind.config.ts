import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#10254b",
        royal: "#173d82",
        accent: "#48b7c8",
      },
      boxShadow: {
        panel: "0 18px 45px rgba(16, 37, 75, 0.12)",
        raised: "0 8px 0 rgba(16, 37, 75, 0.13), 0 18px 30px rgba(16, 37, 75, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
