import { forwardRef } from "react";
import { buttonRecipe } from "./Button.css";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual style. Keys must match Button.css.ts `variants.variant`. */
  variant?: "primary" | "secondary" | "ghost";
  /** Size. Keys must match Button.css.ts `variants.size`. */
  size?: "sm" | "md" | "lg";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={[buttonRecipe({ variant, size }), className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  ),
);

Button.displayName = "Button";


