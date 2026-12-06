#!/usr/bin/env node
/**
 * Enforce Strata's three-level token naming convention (ADR-008 Feature 1).
 *
 *   Level 1 · primitive  — {group}.{scale}.{step}        e.g. color.primary.500, space.4
 *   Level 2 · semantic   — {group}.{role}                e.g. color.background, color.mutedForeground
 *   Level 3 · component  — component.{name}.{property}   e.g. component.button.background
 *
 * Rejects a proposed token unless its path matches one of the levels, so an
 * agent (or a human) cannot introduce a one-off value outside the taxonomy.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const GROUPS = new Set([
  "color",
  "space",
  "radius",
  "font",
  "shadow",
  "motion",
  "component",
]);

const COMPONENT_PROPS = new Set([
  "background",
  "foreground",
  "border",
  "hoverBackground",
  "hover",
  "active",
  "focus",
  "placeholder",
  "radius",
  "subtle",
  "strong",
]);

function walk(node, segments, errors) {
  if (typeof node !== "object" || node === null) return;
  if ("value" in node) {
    const [group, ...rest] = segments;
    if (!GROUPS.has(group)) {
      errors.push(`unknown group "${group}" in "${segments.join(".")}"`);
      return;
    }
    if (group === "component") {
      if (rest.length !== 2) {
        errors.push(
          `component token must be component.{name}.{property}, got "${segments.join(".")}"`,
        );
      } else if (!COMPONENT_PROPS.has(rest[1])) {
        errors.push(
          `unknown component property "${rest[1]}" in "${segments.join(".")}"`,
        );
      }
    }
    return;
  }
  for (const [key, child] of Object.entries(node)) {
    walk(child, [...segments, key], errors);
  }
}

const errors = [];
for (const file of ["tokens/light.json", "tokens/dark.json"]) {
  const full = path.join(root, "packages/strata-ui", file);
  const data = JSON.parse(fs.readFileSync(full, "utf8"));
  walk(data, [], errors);
}

if (errors.length) {
  console.error("✗ token naming violations:");
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log("✓ token naming convention passes");
