import { recipe } from "@vanilla-extract/recipes";
import { themeContract } from "../theme/contract.css";

/**
 * Button recipe — variants and sizes, styled entirely from the token contract.
 * (vanilla-extract `recipe` replaces `class-variance-authority`.)
 */
export const buttonRecipe = recipe({
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: themeContract.space["2"],
    fontFamily: themeContract.font.sans,
    fontWeight: "500",
    borderRadius: themeContract.component.button.radius,
    border: "1px solid transparent",
    cursor: "pointer",
    transition:
      "background-color 120ms ease, border-color 120ms ease, color 120ms ease",
    selectors: {
      "&:focus-visible": {
        outline: `2px solid ${themeContract.color.accent}`,
        outlineOffset: "2px",
      },
      "&:disabled": { opacity: "0.5", cursor: "not-allowed" },
    },
  },
  variants: {
    variant: {
      primary: {
        background: themeContract.component.button.background,
        color: themeContract.component.button.foreground,
        selectors: {
          "&:hover:not(:disabled)": {
            background: themeContract.component.button.hoverBackground,
          },
        },
      },
      secondary: {
        background: themeContract.color.muted,
        color: themeContract.color.foreground,
        borderColor: themeContract.color.border,
        selectors: {
          "&:hover:not(:disabled)": {
            background: themeContract.color.border,
          },
        },
      },
      ghost: {
        background: "transparent",
        color: themeContract.color.foreground,
        selectors: {
          "&:hover:not(:disabled)": {
            background: themeContract.color.muted,
          },
        },
      },
    },
    size: {
      sm: {
        height: "2rem",
        paddingLeft: themeContract.space["2"],
        paddingRight: themeContract.space["2"],
        fontSize: "0.875rem",
      },
      md: {
        height: "2.5rem",
        paddingLeft: themeContract.space["4"],
        paddingRight: themeContract.space["4"],
        fontSize: "1rem",
      },
      lg: {
        height: "3rem",
        paddingLeft: themeContract.space["4"],
        paddingRight: themeContract.space["4"],
        fontSize: "1.125rem",
      },
    },
  },
  defaultVariants: { variant: "primary", size: "md" },
});
