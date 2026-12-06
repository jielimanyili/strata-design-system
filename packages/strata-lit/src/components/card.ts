import { LitElement, html, unsafeCSS } from 'lit';
import styles from './card.scss?inline';

/**
 * `<strata-card>` — a token-driven surface container. API mirrors `<Card>` /
 * `<CardTitle>` / `<CardDescription>` in `@jieli/strata-ui`, collapsed into one
 * element with named slots.
 *
 * Slots:
 *   - `title`       (styled like CardTitle)
 *   - `description` (styled like CardDescription)
 *   - default       (body content)
 */
export class StrataCard extends LitElement {
  static styles = unsafeCSS(styles);

  render() {
    return html`
      <div class="strata-card" part="card">
        <slot name="title"></slot>
        <slot name="description"></slot>
        <slot></slot>
      </div>
    `;
  }
}

if (!customElements.get('strata-card')) {
  customElements.define('strata-card', StrataCard);
}
