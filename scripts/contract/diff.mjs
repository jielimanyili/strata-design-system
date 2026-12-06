#!/usr/bin/env node
// scripts/contract/diff.mjs — the contract diff IS the captured design intent.
// Diff a proposed catalog against the baseline, derive semver from the diff, and
// generate the changelog entry from the diff (never hand-written).
// See references/design-code-workflow.md ("Design intent = the contract diff",
// "Semver — the version is derivable from the diff").

import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { loadCatalog, indexBy } from "./lib.mjs";

export function diffContracts(baseline, proposed) {
  const base = indexBy(baseline, "name");
  const prop = indexBy(proposed, "name");
  const changes = [];

  for (const [name, c] of prop) {
    const b = base.get(name);
    if (!b) {
      changes.push({ kind: "add-component", component: name });
      continue;
    }
    const cVariants = c.variants || {};
    const bVariants = b.variants || {};
    for (const [k, vals] of Object.entries(cVariants)) {
      const bvals = bVariants[k] || [];
      const added = vals.filter((v) => !bvals.includes(v));
      const removed = bvals.filter((v) => !vals.includes(v));
      if (added.length) changes.push({ kind: "add-variant", component: name, variant: k, values: added });
      if (removed.length) changes.push({ kind: "remove-variant", component: name, variant: k, values: removed });
    }
    for (const k of Object.keys(bVariants)) {
      if (!(k in cVariants)) changes.push({ kind: "remove-variant", component: name, variant: k });
    }
    for (const half of ["tokenBindings", "layout"]) {
      const bHalf = b[half] || {};
      const cHalf = c[half] || {};
      for (const [slot, val] of Object.entries(cHalf)) {
        if (!(slot in bHalf)) changes.push({ kind: "add-binding", component: name, half, slot, value: val });
        else if (bHalf[slot] !== val) changes.push({ kind: "change-binding", component: name, half, slot, from: bHalf[slot], to: val });
      }
      for (const slot of Object.keys(bHalf)) {
        if (!(slot in cHalf)) changes.push({ kind: "remove-binding", component: name, half, slot });
      }
    }
  }
  for (const [name] of base) {
    if (!prop.has(name)) changes.push({ kind: "remove-component", component: name });
  }
  return changes;
}

export function semverFor(changes) {
  let major = false;
  let minor = false;
  let patch = false;
  for (const c of changes) {
    if (c.kind === "remove-component" || c.kind === "remove-variant" || c.kind === "remove-binding") major = true;
    else if (c.kind === "add-component" || c.kind === "add-variant" || c.kind === "add-binding") minor = true;
    else if (c.kind === "change-binding") patch = true;
  }
  if (major) return "major";
  if (minor) return "minor";
  if (patch) return "patch";
  return "none";
}

export function changelogFor(changes, { version = "unreleased" } = {}) {
  const groups = {
    "add-component": { title: "Added", fn: (c) => `component \`${c.component}\`` },
    "add-variant": { title: "Added variants", fn: (c) => `\`${c.component}.${c.variant}\`: ${c.values.map((v) => `\`${v}\``).join(", ")}` },
    "add-binding": { title: "Added bindings", fn: (c) => `\`${c.component}\` ${c.half}.${c.slot} = \`${c.value}\`` },
    "change-binding": { title: "Changed bindings", fn: (c) => `\`${c.component}\` ${c.half}.${c.slot}: \`${c.from}\` → \`${c.to}\`` },
    "remove-binding": { title: "Removed bindings", fn: (c) => `\`${c.component}\` ${c.half}.${c.slot} (BREAKING)` },
    "remove-variant": { title: "Removed variants", fn: (c) => `\`${c.component}.${c.variant}\` (BREAKING)` },
    "remove-component": { title: "Removed", fn: (c) => `component \`${c.component}\` (BREAKING)` },
  };
  const byKind = {};
  for (const c of changes) (byKind[c.kind] ||= []).push(c);

  const lines = [`## ${version}`];
  let any = false;
  for (const [kind, { title, fn }] of Object.entries(groups)) {
    const list = byKind[kind];
    if (!list || !list.length) continue;
    lines.push("", `### ${title}`);
    for (const c of list) lines.push(`- ${fn(c)}`);
    any = true;
  }
  if (!any) lines.push("", "_No contract changes._");
  return lines.join("\n") + "\n";
}

function parseArgs(argv) {
  const out = { baseline: null, proposal: null, version: "unreleased", json: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--baseline" && argv[i + 1]) out.baseline = argv[++i];
    else if (a === "--proposal" && argv[i + 1]) out.proposal = argv[++i];
    else if (a === "--version" && argv[i + 1]) out.version = argv[++i];
    else if (a === "--json") out.json = true;
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv);
  const baseline = args.baseline ? JSON.parse(fs.readFileSync(args.baseline, "utf8")) : loadCatalog();
  const proposed = args.proposal ? JSON.parse(fs.readFileSync(args.proposal, "utf8")) : baseline;
  const changes = diffContracts(baseline, proposed);
  const semver = semverFor(changes);
  if (args.json) {
    console.log(JSON.stringify({ changes, semver, changelog: changelogFor(changes, { version: args.version }) }, null, 2));
  } else {
    console.log(changelogFor(changes, { version: args.version }));
    console.log(`semver: ${semver}  (${changes.length} change${changes.length === 1 ? "" : "s"})`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

export default { diffContracts, semverFor, changelogFor };
