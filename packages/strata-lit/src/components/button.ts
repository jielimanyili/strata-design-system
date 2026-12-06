import { LitElement, html, unsafeCSS } from 'lit';
import styles from './button.scss?inline';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * `<strata-button>` — a token-driven button. API mirrors `<Button>` in
 * `@jieli/strata-ui`.
 *
 * @attr variant  primary | secondary | ghost (default primary)
 * @attr size     sm | md | lg (default md)
 * @attr disabled
 */
export class StrataButton extends LitElement {
  static styles = unsafeCSS(styles);

  static shadowRootOptions = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  } as ShadowRootInit;

  static properties = {
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  variant: ButtonVariant = 'primary';
  size: ButtonSize = 'md';
  disabled = false;

  render() {
    return html`
      <button
        type="button"
        class="strata-button strata-button--${this.variant} strata-button--${this.size}"
        ?disabled=${this.disabled}
        part="button"
      >
        <slot></slot>
      </button>
    `;
  }
}

if (!customElements.get('strata-button')) {
  customElements.define('strata-button', StrataButton);
}
