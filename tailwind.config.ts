import type { Config } from "tailwindcss";

// Colours come from the CSS variables in globals.css, so one change updates storefront + admin.
const tok = (name: string) => `color-mix(in srgb, var(--${name}) calc(<alpha-value> * 100%), transparent)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Each colour reads a CSS variable but still supports opacity (bg-success/10) via color-mix.
      colors: {
        background: tok("background"), foreground: tok("foreground"),
        primary: { DEFAULT: tok("primary"), foreground: tok("primary-foreground") },
        secondary: tok("secondary"), accent: tok("accent"), muted: tok("muted"),
        border: tok("border"), success: tok("success"), danger: tok("danger"),
      },
      fontFamily: {
        heading: ["var(--font-heading)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
