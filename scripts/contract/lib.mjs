// scripts/contract/lib.mjs — shared loaders + paths for the contract pipeline.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, "..", ".."); // projects/strata
export const PKG = path.join(ROOT, "packages", "strata-ui");
export const CATALOG_PATH = path.join(PKG, "dist-catalogs", "catalogs.json");
export const DESIGN_INTENT_PATH = path.join(PKG, "contract", "design-intent.json");
export const TOKENS_DIR = path.join(PKG, "tokens");

export function loadJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function loadCatalog() {
  return loadJson(CATALOG_PATH);
}

export function loadDesignIntent() {
  return loadJson(DESIGN_INTENT_PATH);
}

/** Flatten tokens/*.json (Style Dictionary `{ value }` shape) → Set of dot-paths. */
export function flattenTokenPaths() {
  const set = new Set();
  const walk = (node, parts) => {
    if (node && typeof node === "object" && "value" in node) {
      set.add(parts.join("."));
      return;
    }
    for (const [k, v] of Object.entries(node || {})) walk(v, [...parts, k]);
  };
  for (const f of ["light.json", "dark.json"]) {
    walk(loadJson(path.join(TOKENS_DIR, f)), []);
  }
  return set;
}

export function indexBy(catalog, key) {
  return new Map((catalog.components || []).map((c) => [c[key], c]));
}
