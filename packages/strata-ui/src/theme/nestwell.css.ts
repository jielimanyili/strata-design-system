import { createTheme } from "@vanilla-extract/css";
import { themeContract } from "./contract.css";

const shape = {
  radius: { sm: "8px", md: "14px", lg: "20px" },
  space: { "1": "4px", "2": "8px", "4": "16px" },
  font: {
    sans: "\"Nunito\", ui-sans-serif, system-ui, sans-serif",
    display: "\"Fraunces\", Georgia, serif",
  },
};

/**
 * Nestwell — a second brand: warm, rounded, residential real-estate (light).
 * Same token contract as Strata, different values.
 */
export const nestwellTheme = createTheme(themeContract, {
  color: {
    background: "#faf7f2",
    foreground: "#2d2a26",
    muted: "#f1ece4",
    border: "#e5ddd2",
    accent: "#c2410c",
    accentForeground: "#ffffff",
    accentHover: "#9a3412",
  },
  component: {
    button: {
      background: "#c2410c",
      foreground: "#ffffff",
      hoverBackground: "#9a3412",
      radius: "14px",
    },
  },
  shadow: {
    md: "0 6px 12px -4px rgb(194 65 12 / 0.18), 0 3px 6px -3px rgb(0 0 0 / 0.08)",
  },
  ...shape,
});

/** Nestwell — dark mode. */
export const nestwellDarkTheme = createTheme(themeContract, {
  color: {
    background: "#1c1917",
    foreground: "#f5f5f4",
    muted: "#292524",
    border: "#44403c",
    accent: "#ea580c",
    accentForeground: "#ffffff",
    accentHover: "#c2410c",
  },
  component: {
    button: {
      background: "#ea580c",
      foreground: "#ffffff",
      hoverBackground: "#c2410c",
      radius: "14px",
    },
  },
  shadow: {
    md: "0 6px 12px -4px rgb(0 0 0 / 0.5), 0 3px 6px -3px rgb(0 0 0 / 0.4)",
  },
  ...shape,
});

