#!/usr/bin/env node
// scripts/contract/check.mjs — CI drift check.
// Regenerate catalogs.json from the component sources and verify it is
// byte-identical to the committed artifact. This enforces "regenerate schema
// from types → diff against catalogs.json's API half → must match"
// (references/design-code-workflow.md). A hand-edited API half, or a stale
// design-intent merge, fails here.
//
// Run this FIRST in CI (before any build step) so the on-disk file is still the
// committed version being validated.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { PKG, CATALOG_PATH } from "./lib.mjs";

const before = fs.readFileSync(CATALOG_PATH, "utf8");
execFileSync(process.execPath, [path.join(PKG, "scripts", "build-catalogs.mjs")], { stdio: "inherit" });
const after = fs.readFileSync(CATALOG_PATH, "utf8");

if (before !== after) {
  console.error("✖ catalogs.json is stale — run `node packages/strata-ui/scripts/build-catalogs.mjs` and commit the result.");
  process.exit(1);
}
console.log("✓ catalogs.json matches regeneration (API half + design intent — no drift).");
