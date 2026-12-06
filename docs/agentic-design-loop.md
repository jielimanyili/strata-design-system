# Agent-authored design-system loop — feature checklist

> Target state derived from a peer practitioner's description of their built system (recorded in `resume/docs/adr-008-ai-native-design-loop-signal.md`). Treat as **directional targets, not a spec** — the source is one anonymous, unverified reply.

## The loop we're building toward

```
agent authors (token / variant / component)
        → raises PR
        → gate in CI (validate | admit)
        → blast-radius report (before/after, per affected page)
        → human reviews PR (description = design intent; diff = implementation)
        → approve / reject-with-comments
        → merge → diff → semver → changelog
        → CD: deploy updated catalog + contract
        → notify consumers + runtime (new allow-list is live)
```

**Division of labor (the contract):** the agent *authors and raises the PR*; the human *reviews, approves/rejects*. The trust boundary is the PR review, not human authorship.

---

## Trust boundary — the maintenance-loop gap (missing component)

**Uniform rule:** everything in the **maintenance loop** is a **PR** — the agent authors and raises it; the human reviews. What varies is the *review burden*, not the *mechanism*. The **runtime loop** is the one place that never gets a PR: it's a membership check against the allow-list.

| Change | Loop | Mechanism | Human review burden |
|---|---|---|---|
| Component-tier *token* | maintenance | PR + gate | Light — naming/taxonomy + token-bindings check |
| New *variant* of existing component | maintenance | PR + `validate` gate | Light — sanity check ("why this variant, not a composition?") |
| *New component* | maintenance | PR + `admit` gate | Heavy — **design decision from the PR description** (primitive vs composition vs app-level) |
| Component missing at *runtime* | runtime | **No PR** — membership check | None — reject + fall back |

**Maintenance vs. runtime (the row-2 / row-3 distinction):**
- **Maintenance** = design-time, a human gate *is* available, and the question is *"should this become part of the system?"* → the agent raises a PR, and a change is *allowed to happen* once approved.
- **Runtime** = real-time, no human to ask, and the question is *"am I allowed to use this right now?"* → the agent can only *fall back*; the system is fixed. **No PR, ever.**

**They feed each other:** maintenance is how the catalog grows over time; runtime is a snapshot of whatever maintenance has **deployed** — not merely merged. The CD step is the hand-off: it publishes the updated catalog + contract, and the runtime allow-list is re-read from the deployed artifact. Until deploy completes, a merged-but-undeployed change is *not yet* renderable. Conflating them — letting runtime create a missing component — is the one failure mode that turns the allow-list into an open gate.

**The CD step (deploy the updated catalog + contract):** after merge, CI/CD publishes the regenerated `catalogs.json` + tokens as a new versioned artifact. Strata already version-pins via jsdelivr and has a changesets release flow — the gap is wiring **merge → deploy** as an automatic trigger instead of a manual `pnpm release`. This is what makes "maintenance feeds runtime" concrete.

**The design decision lives in the PR description, not the diff.** For a new component, the shape decision (primitive vs composition vs app-level) is front-loaded into the PR description — why a new primitive, what alternatives were considered, which existing components could have composed it — so the human decides the shape *before* reading the code. The **gap record** doesn't disappear; it becomes a section of the PR description. Optional: open a new-component PR as a **draft** to signal "proposal, shape not yet blessed."

**Why "repair" is the wrong verb:** repair implies the agent both knows the right fix and applies it. For a token, fine. For a component, the agent can't know whether the system wants a new primitive vs. a composition of existing ones — that's the design judgment the human review exists to protect.

---

## What we already have (do not rebuild)

| Capability | Where | Status |
|---|---|---|
| Contract gate (validate/admit) | `scripts/contract/gate.mjs` | ✅ done (ADR-011) |
| Diff → semver + changelog | `scripts/contract/diff.mjs` | ✅ done (ADR-011) |
| CI drift check | `scripts/contract/check.mjs` | ✅ done (ADR-011) |
| Figma projection | `scripts/contract/project-figma.mjs` | ✅ done (ADR-011) |
| Versioned artifact publishing | jsdelivr (pinned) + npm (changesets) | ⚠️ partial — manual, not yet wired to merge |
| Machine-readable design guidance | `docs/guidelines.json` (automated/llm/human modes) | ✅ done |
| Component visual regression | Storybook + Chromatic | ✅ done |
| Agent composes UI *at runtime* | `a2ui-strata-renderer` (separate loop) | ✅ done |

The gaps below are **evolutionary**, layered on top of this — not a from-zero build.

---

## Feature 1 — Three-level token taxonomy + machine-enforced naming

**Current state:** tokens are **two levels** in `packages/strata-ui/tokens/light.json` —
- **Primitive** scale: `color.primary.50…700`, `color.gray.50…900`, `space.*`, `radius.*`, `font.*`, `shadow.*`, `motion.*`.
- **Semantic** roles: `background`, `foreground`, `muted`, `mutedForeground`, `border`, `accent`, `accentForeground`, `destructive`, `success`, `warning` (+ `*Soft`).

**Gap:** no **component tier** (`button-bg`, `card-border`, `input-border`…). Components bind to semantic tokens directly, so a primitive change's blast radius is *not* traceable per component, and the naming convention is implicit (`--strata-{category}-{…}`), not an enforced rule the agent must follow.

**Build:**
1. Add a **component tier** to `tokens/*.json` (e.g., `component.button.bg`, `component.card.border`), bound to semantic tokens.
2. Codify the **naming convention as a machine-readable rule** — e.g., a `token-lint.mjs` in `scripts/contract/` (or a `"mode": "automated"` criterion in `guidelines.json`) that rejects a proposed token unless its name matches the three-level pattern. This is the "agent follows the convention when it adds new ones" mechanic.

---

## Feature 2 — Blast-radius surfacing (before/after per affected page)

**Current state:** Chromatic diffs **components** in isolation. There is no answer to "which *consumer pages* does this token/component change touch, and what do they look like before/after."

**Gap:** the poster's killer feature — a per-change report of **every affected page with before/after screenshots**. This is the difference between a gate that *exists* and a gate that gives the human *visual confidence* before approving.

**Build:**
1. Derive a **token → component → page** dependency map (components already bind via `var(--strata-*)`; the demo app's pages are the consumer surface).
2. Add a **screenshot diff harness** — e.g., Playwright snapshots of `apps/demo` pages against a baseline, run on contract change — emitting a per-change report: *"`--strata-color-accent` change affects pages X, Y, Z"* with before/after images.
3. Feed that report into the gate output (Feature 3), so it travels with the review, not separately.

---

## Feature 3 — Notification + chat/comment review loop

**Current state:** the gate/diff are **CLI + PR** review (`pnpm contract:gate --admit`, then a normal PR). No push notification; the diff+comment review surface is a code PR, not embedded in the notification.

**Gap:** the human gate is **polled, not pushed**, and review isn't attached to the notification.

**Build:**
1. Emit the `diff.mjs` output + the Feature-2 blast-radius report as a **review artifact** on merge/change — e.g., a PR comment or chat message: *what changed, before/after per affected page, open-the-diff.*
2. Add a **push notification** on UI-kit change (app/webhook), so the review "can't be missed."
3. Wire an **approve/reject + comment** action back into `gate.mjs` (`--admit` today; extend to a real review decision with comments that loop back to the agent for fixes).

---

## Non-goals & honesty

- **Do not conflate the two loops.** This checklist is about the agent **maintaining the design system** (editing tokens/components, human gates). The `a2ui-strata-renderer` is about the agent **composing UI at runtime** from the catalog. They share tokens/catalog but are different trust boundaries — keep both.
- **Source is unverified.** One anonymous reply, possibly simplified. Validate each mechanic against a second, sourced system before over-building.
- **Order of work:** Feature 1 (taxonomy) is the prerequisite — Features 2–3 depend on knowing a change's blast radius, which needs the component tier.
