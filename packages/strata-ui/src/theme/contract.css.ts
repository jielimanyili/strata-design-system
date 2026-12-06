import { createThemeContract } from "@vanilla-extract/css";

/**
 * The token contract — the single source of truth for what a theme must
 * provide. Every brand is a set of values for exactly these keys, and
 * `createTheme` type-checks that each brand supplies all of them.
 *
 * NOTE (scaffold): values are curated by hand for now. The follow-up is to
 * generate this from the single source of truth (figma-tokens/ via
 * Style Dictionary) so tokens are never duplicated.
 */
export const themeContract = createThemeContract({
  color: {
    background: null,
    foreground: null,
    muted: null,
    border: null,
    accent: null,
    accentForeground: null,
    accentHover: null,
  },
  component: {
    button: {
      background: null,
      foreground: null,
      hoverBackground: null,
      radius: null,
    },
  },
  radius: {
    sm: null,
    md: null,
    lg: null,
  },
  space: {
    "1": null,
    "2": null,
    "4": null,
  },
  font: {
    sans: null,
    display: null,
  },
  shadow: {
    md: null,
  },
});
