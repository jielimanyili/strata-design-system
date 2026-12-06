import type { CSSProperties, ReactNode } from "react";

/**
 * JSX types for the `@jiel/strata-lit` custom elements, so they can be used
 * directly in React JSX. The element APIs mirror `@jiel/strata-ui` (see
 * packages/strata-lit/src/components/*).
 */
interface StrataLitElementProps {
  children?: ReactNode;
  className?: string;
  slot?: string;
  style?: CSSProperties;
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "strata-button": StrataLitElementProps & {
        variant?: "primary" | "secondary" | "ghost";
        size?: "sm" | "md" | "lg";
        disabled?: boolean;
      };
      "strata-card": StrataLitElementProps;
      "strata-tabs": StrataLitElementProps & {
        labels?: string;
        active?: number;
      };
    }
  }
}
