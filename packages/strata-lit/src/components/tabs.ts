import { LitElement, html, unsafeCSS } from 'lit';
import styles from './tabs.scss?inline';

/**
 * `<strata-tabs>` — an accessible tab set with roving tabindex and arrow-key
 * navigation. The tab list and panels live inside one shadow root so ARIA
 * `aria-controls` / `aria-labelledby` references stay in scope (ADR-008).
 *
 * @attr labels  comma-separated tab labels, e.g. labels="Overview,Settings"
 * @attr active  0-based index of the selected tab (default 0)
 *
 * Each panel is provided as a named slot: `<div slot="panel-0">…</div>`.
 * Emits a `strata-tab-change` CustomEvent (bubbles, composed) with
 * `detail = { index, label }`.
 */
export class StrataTabs extends LitElement {
  static styles = unsafeCSS(styles);

  static properties = {
    labels: { type: String },
    active: { type: Number, reflect: true },
  };

  labels = '';
  active = 0;

  get items(): string[] {
    return this.labels.split(',').map((s) => s.trim()).filter(Boolean);
  }

  private select(index: number): void {
    const next = Math.max(0, Math.min(index, this.items.length - 1));
    if (next === this.active) return;
    this.active = next;
    this.dispatchEvent(
      new CustomEvent('strata-tab-change', {
        detail: { index: next, label: this.items[next] },
        bubbles: true,
        composed: true,
      }),
    );
    void this.updateComplete.then(() => this.focusTab(next));
  }

  private focusTab(index: number): void {
    this.shadowRoot?.querySelector<HTMLButtonElement>(`#tab-${index}`)?.focus();
  }

  private onKeydown(e: KeyboardEvent, index: number): void {
    const n = this.items.length;
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowRight': next = (index + 1) % n; break;
      case 'ArrowLeft': next = (index - 1 + n) % n; break;
      case 'Home': next = 0; break;
      case 'End': next = n - 1; break;
      default: return;
    }
    e.preventDefault();
    this.select(next);
  }

  render() {
    const items = this.items;
    return html`
      <div role="tablist" class="strata-tabs-list" part="tablist">
        ${items.map(
          (label, i) => html`
            <button
              type="button"
              role="tab"
              id="tab-${i}"
              aria-selected=${i === this.active ? 'true' : 'false'}
              aria-controls="panel-${i}"
              tabindex=${i === this.active ? 0 : -1}
              class=${i === this.active ? 'strata-tabs-tab strata-tabs-tab--active' : 'strata-tabs-tab'}
              @click=${() => this.select(i)}
              @keydown=${(e: KeyboardEvent) => this.onKeydown(e, i)}
            >${label}</button>
          `,
        )}
      </div>
      ${items.map(
        (_, i) => html`
          <div
            role="tabpanel"
            id="panel-${i}"
            aria-labelledby="tab-${i}"
            part="panel"
            ?hidden=${i !== this.active}
          >
            <slot name="panel-${i}"></slot>
          </div>
        `,
      )}
    `;
  }
}

if (!customElements.get('strata-tabs')) {
  customElements.define('strata-tabs', StrataTabs);
}
