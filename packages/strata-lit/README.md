# @jieli/strata-lit

Framework-agnostic **Web Components** (Lit 3 + TypeScript) for the Strata design
system. Consumes the shared Strata design tokens (`--strata-*` CSS custom
properties) — load `@jieli/strata-ui/styles.css` once at the document level;
custom properties inherit through the shadow boundary, so theming
(`.strata-dark`) works unchanged.

## Usage

```html
<link rel="stylesheet" href="@jieli/strata-ui/styles.css" />
<script type="module" src="@jieli/strata-lit/dist/strata-lit.js"></script>

<strata-button variant="primary" size="md">Save</strata-button>

<strata-card>
  <h3 slot="title">Title</h3>
  <p slot="description">Supporting detail</p>
  <p>Body content</p>
</strata-card>

<strata-tabs labels="Overview,Settings,Billing">
  <div slot="panel-0">Overview panel</div>
  <div slot="panel-1">Settings panel</div>
  <div slot="panel-2">Billing panel</div>
</strata-tabs>
```

## Components

| Element | API |
|---|---|
| `<strata-button>` | `variant` (primary\|secondary\|ghost), `size` (sm\|md\|lg), `disabled` |
| `<strata-card>` | slots: default, `title`, `description` |
| `<strata-tabs>` | `labels` (comma-separated), `active`; panels via `slot="panel-N"`; emits `strata-tab-change` |

## Build

```bash
pnpm --filter @jieli/strata-lit build   # vite build + declaration emit
pnpm --filter @jieli/strata-lit typecheck
```

See ADR-008 for the design rationale and parity contract with `@jieli/strata-ui`.
