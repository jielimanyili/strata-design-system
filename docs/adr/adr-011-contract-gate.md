# ADR-011: Contract gate, diff, and semver pipeline

**Date:** 2026-11-20
**Status:** Accepted

**Related:** ADR-006 (token codegen), ADR-010 (catalogs.json contract), `references/design-code-workflow.md`, `docs/figma-integration.md`

## Context

The contract (`catalogs.json`, ADR-010) had two halves but no enforcement:

- the design-intent half was always empty (`build-catalogs.mjs` hardcoded `tokenBindings: {}` / `layout: {}`);
- there was no gate to reject drift or validate proposals;
- the "diff = design intent" and "semver from the diff" mechanics from the reference workflow existed only in prose.

## Decision

Add a small, dependency-free `scripts/contract/` pipeline:

1. **Design intent merge** — `packages/strata-ui/contract/design-intent.json` is the authored half; `build-catalogs.mjs` merges it into the catalog. Also extend the parser to derive variant enums from Props-interface literal unions (covers `@vanilla-extract/recipes`) and `defaultVariants` from the sibling `<Name>.css.ts`.
2. **Gate** (`gate.mjs`) — symmetric gate with two modes: `validate` (existing components: API half must match the generated catalog, bindings must use known tokens) and `admit` (new component: structural checks + known/proposed tokens).
3. **Diff + semver** (`diff.mjs`) — diff a proposal against the baseline, derive major/minor/patch from the diff, and generate the changelog from the diff.
4. **Figma projection** (`project-figma.mjs`) — Loop 2 deploy step: tokens + catalog → write-to-canvas plan (`figma-projection/figma-plan.{json,md}`); optional MCP write with an OAuth bearer token.
5. **Drift check** (`check.mjs`) — regenerate `catalogs.json` and require it to be byte-identical to the committed artifact (enforces "regenerate schema → diff → must match"). Runs first in CI.

## Rationale

- Completes the Contract-First mechanics from the reference doc as runnable code.
- No new dependencies (Node ≥ 18 built-ins + `node:test`), consistent with the repo's existing zero-dependency scripts (`scripts/*.mjs`).
- The gate/diff functions are pure and importable → deterministically testable without a live Figma.

## Consequences

### Positive
- The design-intent half is real and review-gated; Button now carries a full API half (`variant`, `size`) plus token bindings.
- Loop 1 (propose → gate → diff → semver) and Loop 2 (regenerate → drift check) are both exercised by `scripts/contract/contract.test.mjs`.

### Negative / trade-offs
- The parser is still pattern-based (ADR-010); a component that breaks conventions silently loses metadata. Mitigation: `check.mjs` catches stale catalogs in CI.
- `figma-plan.*` is a generated-but-committed projection; like `catalogs.json` it is deterministic and reviewable, but must be regenerated when the contract changes.
- The MCP write path is adaptive/best-effort (write-to-canvas is beta; run it as an on-demand human-triggered step, not CI-automated CD — see `docs/figma-integration.md`).
