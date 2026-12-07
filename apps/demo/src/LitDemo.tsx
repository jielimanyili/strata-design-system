import "@jiel/strata-lit";
import { Card, CardDescription, CardTitle } from "@jiel/strata-ui";

/**
 * Web Components demo — the same Strata tokens, rendered as framework-agnostic
 * custom elements (`@jiel/strata-lit`). Importing the package registers
 * <strata-button>, <strata-card>, and <strata-tabs> as a side effect; the
 * elements consume the same `--strata-*` CSS custom properties as the React
 * components, so theming (light/dark, brand) applies identically.
 */
export function LitDemo() {
  return (
    <main className="demo-main">
      <Card>
        <CardTitle as="h2">Buttons — custom elements</CardTitle>
        <CardDescription>
          @jiel/strata-lit renders the same tokens without React — usable from
          any framework, or none.
        </CardDescription>
        <div className="demo-row">
          <strata-button variant="primary">Primary</strata-button>
          <strata-button variant="secondary">Secondary</strata-button>
          <strata-button variant="ghost">Ghost</strata-button>
          <strata-button disabled>Disabled</strata-button>
        </div>
        <div className="demo-row">
          <strata-button size="sm">Small</strata-button>
          <strata-button size="md">Medium</strata-button>
          <strata-button size="lg">Large</strata-button>
        </div>
      </Card>

      <Card>
        <CardTitle as="h2">Card &amp; tabs — slotted content</CardTitle>
        <CardDescription>
          Named slots map to the React CardTitle / CardDescription API.
        </CardDescription>
        <div className="demo-stack">
          <strata-card>
            <span slot="title">Shipping address</span>
            <span slot="description">Saved from your last order.</span>
            <div>1600 Amphitheatre Pkwy, Mountain View, CA</div>
          </strata-card>

          <strata-tabs labels="Overview,Settings,Billing">
            <div slot="panel-0">Workspace stats and activity.</div>
            <div slot="panel-1">Team roles and permissions.</div>
            <div slot="panel-2">Payment methods and invoices.</div>
          </strata-tabs>
        </div>
      </Card>
    </main>
  );
}
