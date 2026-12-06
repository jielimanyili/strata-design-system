#!/usr/bin/env node
// scripts/contract/gate.mjs — the symmetric validation gate.
// "The model proposes, the gate enforces, review approves." (references/design-code-workflow.md)
//
// Two modes:
//   • validate (default) — modify existing components only. The API half (name +
//     variant enums + defaults) must match the generated catalog (it is DERIVED
//     from code, so any change here is a drift error), and every binding must use
//     a known token path.
//   • admit — a new component passes structural checks (PascalCase name, well-formed
//     variants/defaultVariants) and must bind to known (or explicitly-proposed)
//     tokens. There is "no API to match yet" for a component not in the baseline.
//
// Usage:
//   node scripts/contract/gate.mjs --proposal proposal.json
//   node scripts/contract/gate.mjs --proposal proposal.json --admit
//   node scripts/contract/gate.mjs --proposal proposal.json --new-tokens new-tokens.json
//
// proposal.json has the same shape as catalogs.json ({ components: [...] }).
// Output: JSON `{ ok, errors, admitted }`; exit 1 when the gate fails.

import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { loadCatalog, flattenTokenPaths, indexBy } from "./lib.mjs";

const PASCAL = /^[A-Z][A-Za-z0-9]*$/;

function bindingErrors(comp, known, errors) {
  const bindings = { ...(comp.tokenBindings || {}), ...(comp.layout || {}) };
  for (const [slot, tokenPath] of Object.entries(bindings)) {
    if (typeof tokenPath !== "string" || tokenPath.trim() === "") continue;
    if (!known.has(tokenPath)) {
      errors.push({
        component: comp.name,
        message: `unknown token "${tokenPath}" for binding "${slot}"`,
      });
    }
  }
}

function admitComponent(comp, known, errors) {
  let ok = true;
  if (!PASCAL.test(comp.name)) {
    errors.push({ component: comp.name, message: `name "${comp.name}" is not PascalCase` });
    ok = false;
  }
  if (comp.variants !== undefined && comp.variants !== null) {
    if (typeof comp.variants !== "object" || Array.isArray(comp.variants)) {
      errors.push({ component: comp.name, message: "variants must be an object of enum arrays" });
      ok = false;
    } else {
      for (const [k, v] of Object.entries(comp.variants)) {
        if (!Array.isArray(v) || v.length === 0 || !v.every((x) => typeof x === "string")) {
          errors.push({ component: comp.name, message: `variant "${k}" must be a non-empty array of strings` });
          ok = false;
        }
      }
    }
  }
  const variantKeys = Object.keys(
    comp.variants && typeof comp.variants === "object" ? comp.variants : {},
  );
  if (comp.defaultVariants !== undefined && comp.defaultVariants !== null) {
    for (const [k, v] of Object.entries(comp.defaultVariants)) {
      if (!variantKeys.includes(k)) {
        errors.push({ component: comp.name, message: `defaultVariants key "${k}" is not a declared variant` });
        ok = false;
      } else if (v !== undefined && !comp.variants[k].includes(v)) {
        errors.push({ component: comp.name, message: `defaultVariants["${k}"]="${v}" is not in variants` });
        ok = false;
      }
    }
  }
  bindingErrors(comp, known, errors);
  return ok;
}

export function gate(proposed, baseline, tokenPaths, { mode = "validate", newTokens = [] } = {}) {
  const known = new Set([...tokenPaths, ...newTokens]);
  const baselineByName = indexBy(baseline, "name");
  const errors = [];
  const admitted = [];

  for (const comp of proposed.components || []) {
    const existing = baselineByName.get(comp.name);
    if (existing) {
      // The API half is *derived* from code — any change here is drift.
      if (JSON.stringify(comp.variants || {}) !== JSON.stringify(existing.variants || {})) {
        errors.push({ component: comp.name, message: "API half drifted: variants changed (regenerate from code, never hand-edit)" });
      }
      if (JSON.stringify(comp.defaultVariants || {}) !== JSON.stringify(existing.defaultVariants || {})) {
        errors.push({ component: comp.name, message: "API half drifted: defaultVariants changed (regenerate from code, never hand-edit)" });
      }
      bindingErrors(comp, known, errors);
    } else {
      if (mode !== "admit") {
        errors.push({ component: comp.name, message: `unknown component — admit mode required to add "${comp.name}"` });
        continue;
      }
      if (admitComponent(comp, known, errors)) admitted.push(comp.name);
    }
  }

  return { ok: errors.length === 0, errors, admitted };
}

function parseArgs(argv) {
  const out = { proposal: null, admit: false, newTokensFile: null };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--proposal" && argv[i + 1]) out.proposal = argv[++i];
    else if (a === "--new-tokens" && argv[i + 1]) out.newTokensFile = argv[++i];
    else if (a === "--admit") out.admit = true;
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv);
  if (!args.proposal) {
    console.error("Usage: node scripts/contract/gate.mjs --proposal <file> [--admit] [--new-tokens <file>]");
    process.exit(2);
  }
  const baseline = loadCatalog();
  const tokenPaths = flattenTokenPaths();
  const proposed = JSON.parse(fs.readFileSync(args.proposal, "utf8"));
  const newTokens = args.newTokensFile
    ? JSON.parse(fs.readFileSync(args.newTokensFile, "utf8"))
    : [];
  const result = gate(proposed, baseline, tokenPaths, {
    mode: args.admit ? "admit" : "validate",
    newTokens,
  });
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.ok ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

export default gate;
