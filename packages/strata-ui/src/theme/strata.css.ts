import { createTheme } from "@vanilla-extract/css";
import { themeContract } from "./contract.css";

const shape = {
  radius: { sm: "6px", md: "10px", lg: "14px" },
  space: { "1": "4px", "2": "8px", "4": "16px" },
  font: {
    sans: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif",
    display: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif",
  },
};

/** Strata — the default brand: cool, sharp, professional SaaS (light). */
export const strataTheme = createTheme(themeContract, {
  color: {
    background: "#ffffff",
    foreground: "#0f172a",
    muted: "#f1f5f9",
    border: "#e2e8f0",
    accent: "#2563eb",
    accentForeground: "#ffffff",
    accentHover: "#1d4ed8",
  },
  component: {
    button: {
      background: "#2563eb",
      foreground: "#ffffff",
      hoverBackground: "#1d4ed8",
      radius: "10px",
    },
  },
  shadow: {
    md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
  },
  ...shape,
});

/** Strata — dark mode. */
export const strataDarkTheme = createTheme(themeContract, {
  color: {
    background: "#0f172a",
    foreground: "#f8fafc",
    muted: "#1e293b",
    border: "#334155",
    accent: "#3b82f6",
    accentForeground: "#ffffff",
    accentHover: "#2563eb",
  },
  component: {
    button: {
      background: "#3b82f6",
      foreground: "#ffffff",
      hoverBackground: "#2563eb",
      radius: "10px",
    },
  },
  shadow: {
    md: "0 4px 6px -1px rgb(0 0 0 / 0.5), 0 2px 4px -2px rgb(0 0 0 / 0.4)",
  },
  ...shape,
});

