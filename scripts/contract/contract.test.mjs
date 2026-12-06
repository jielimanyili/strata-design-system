// scripts/contract/contract.test.mjs — deterministic PoC for the
// Contract-First workflow. Exercises both loops without a live Figma:
//   • Loop 1 (designer proposes from Figma) → gate (validate) → diff → semver.
//   • Loop 2 (engineer edits code) → the API half is regenerated, never edited.
//   • The gate rejects drift + unknown tokens/components; admits valid new ones.
// Run: node --test scripts/contract/contract.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gate } from "./gate.mjs";
import { diffContracts, semverFor, changelogFor } from "./diff.mjs";
import { loadCatalog, flattenTokenPaths } from "./lib.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const baseline = loadCatalog();
const tokens = flattenTokenPaths();
const byName = new Map(baseline.components.map((c) => [c.name, c]));
const clone = (x) => JSON.parse(JSON.stringify(x));
const proposed = () => clone(baseline);

test("catalog is complete: Button API derived + design intent merged", () => {
  const button = byName.get("Button");
  assert.ok(button, "Button present");
  assert.deepEqual(button.variants.variant, ["primary", "secondary", "ghost"]);
  assert.deepEqual(button.variants.size, ["sm", "md", "lg"]);
  assert.deepEqual(button.defaultVariants, { variant: "primary", size: "md" });
  assert.equal(button.tokenBindings.background, "color.accent");
});

test("gate(validate) rejects hand-edited API half (variant drift)", () => {
  const p = proposed();
  p.components.find((c) => c.name === "Button").variants.variant.push("link");
  const r = gate(p, baseline, tokens);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /API half drifted/.test(e.message)));
});

test("gate(validate) rejects unknown token binding", () => {
  const p = proposed();
  p.components.find((c) => c.name === "Button").tokenBindings.background = "color.nope";
  const r = gate(p, baseline, tokens);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /unknown token/.test(e.message)));
});

test("gate(validate) rejects unknown component", () => {
  const p = proposed();
  p.components.push({ name: "Foo", variants: {}, defaultVariants: {}, tokenBindings: {}, layout: {} });
  const r = gate(p, baseline, tokens);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /admit mode required/.test(e.message)));
});

test("gate(admit) admits a valid new component", () => {
  const p = proposed();
  p.components.push({
    name: "Avatar",
    variants: { size: ["sm", "md", "lg"] },
    defaultVariants: { size: "md" },
    tokenBindings: { background: "color.accent" },
    layout: {},
  });
  const r = gate(p, baseline, tokens, { mode: "admit" });
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.admitted, ["Avatar"]);
});

test("gate(admit) rejects a malformed new component", () => {
  const p = proposed();
  p.components.push({
    name: "avatar", // wrong case
    variants: { size: "md" }, // not an array
    defaultVariants: { bogus: "x" },
    tokenBindings: { bg: "color.nope" },
    layout: {},
  });
  const r = gate(p, baseline, tokens, { mode: "admit" });
  assert.equal(r.ok, false);
  assert.ok(r.errors.length >= 2, JSON.stringify(r.errors));
});

test("diff: token binding change → patch", () => {
  const p = proposed();
  p.components.find((c) => c.name === "Button").tokenBindings.background = "color.primary.500";
  const changes = diffContracts(baseline, p);
  assert.ok(changes.some((c) => c.kind === "change-binding" && c.component === "Button"));
  assert.equal(semverFor(changes), "patch");
});

test("diff: add variant → minor", () => {
  const p = proposed();
  p.components.find((c) => c.name === "Button").variants.variant = ["primary", "secondary", "ghost", "link"];
  const changes = diffContracts(baseline, p);
  assert.ok(changes.some((c) => c.kind === "add-variant" && c.variant === "variant"));
  assert.equal(semverFor(changes), "minor");
});

test("diff: add component → minor", () => {
  const p = proposed();
  p.components.push({ name: "Avatar", variants: {}, defaultVariants: {}, tokenBindings: {}, layout: {} });
  assert.equal(semverFor(diffContracts(baseline, p)), "minor");
});

test("diff: remove component → major", () => {
  const p = proposed();
  p.components = p.components.filter((c) => c.name !== "Badge");
  const changes = diffContracts(baseline, p);
  assert.ok(changes.some((c) => c.kind === "remove-component" && c.component === "Badge"));
  assert.equal(semverFor(changes), "major");
});

test("changelog is generated from the diff", () => {
  const p = proposed();
  p.components.find((c) => c.name === "Button").tokenBindings.background = "color.primary.500";
  const md = changelogFor(diffContracts(baseline, p), { version: "v0.1.1" });
  assert.ok(md.includes("## v0.1.1"));
  assert.ok(md.includes("Button"));
});

test("Loop 1 end-to-end: Figma proposal → gate → diff → patch", () => {
  // Simulate a designer tightening Button padding (captured from Figma, Loop 1).
  const p = proposed();
  const button = p.components.find((c) => c.name === "Button");
  button.layout.paddingX = "space.6"; // was space.4
  const g = gate(p, baseline, tokens);
  assert.equal(g.ok, true, JSON.stringify(g.errors));
  const changes = diffContracts(baseline, p);
  assert.ok(changes.some((c) => c.kind === "change-binding" && c.slot === "paddingX"));
  assert.equal(semverFor(changes), "patch");
});

test("check.mjs: regenerated catalog matches committed (no drift)", () => {
  execFileSync(process.execPath, [path.join(__dirname, "check.mjs")], { stdio: "inherit" });
});
