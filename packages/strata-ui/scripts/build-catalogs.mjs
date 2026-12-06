// build-catalogs.mjs — generates dist-catalogs/catalogs.json from the
// component sources. The contract has two halves:
//   • API half (name + variant enums + defaults) — DERIVED from the code
//     (cva definitions, Props-interface literal unions, and vanilla-extract
//     recipe defaults). Regenerated on every build → cannot drift.
//   • Design-intent half (tokenBindings + layout) — AUTHORED in
//     contract/design-intent.json (captured from Figma via Loop 1) and merged
//     in here. Review-gated by scripts/contract/gate.mjs.
// See docs/figma-integration.md, adr-010-catalogs-contract.md, adr-011-contract-gate.md.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, ".."); // packages/strata-ui
const componentsDir = path.join(root, "src", "components");
const outDir = path.join(root, "dist-catalogs");
const designIntentPath = path.join(root, "contract", "design-intent.json");

/** Return the balanced {…} block starting at `from` (src[from] must be "{"). */
function balanced(src, from) {
  let depth = 0;
  for (let i = from; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--;
      if (depth === 0) return src.slice(from, i + 1);
    }
  }
  return null;
}

/** Find `key`, then return the balanced {…} block that follows it. */
function blockAfter(src, key) {
  const idx = src.indexOf(key);
  if (idx === -1) return null;
  let i = idx + key.length;
  while (i < src.length && /[\s:]/.test(src[i])) i++;
  if (src[i] !== "{") return null;
  return balanced(src, i);
}

/** variants: { name: { value: "…", … }, … } → { name: [values] } */
function parseVariants(block) {
  if (!block) return {};
  const out = {};
  const re = /(\w+)\s*:\s*\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(block)) !== null) {
    const keys = [...m[2].matchAll(/(\w+)\s*:/g)].map((k) => k[1]);
    if (keys.length) out[m[1]] = keys;
  }
  return out;
}

/** { key: "value", … } → { key: value } */
function parseFlat(block) {
  if (!block) return {};
  const out = {};
  const re = /(\w+)\s*:\s*["']([^"']*)["']/g;
  let m;
  while ((m = re.exec(block)) !== null) out[m[1]] = m[2];
  return out;
}

/** Extract `interface XProps { … }` as a balanced block, or null. */
function interfaceBlock(src, name) {
  const idx = src.search(new RegExp(`interface\\s+${name}Props\\b`));
  if (idx === -1) return null;
  let i = idx;
  while (i < src.length && src[i] !== "{") i++;
  return src[i] === "{" ? balanced(src, i) : null;
}

/** `variant?: "a" | "b"` literal-union props → { variant: ["a", "b"] }. */
function parsePropsUnions(src) {
  const out = {};
  const re =
    /(\w+)\s*\?\s*:\s*((?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')(?:\s*\|\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'))*)\s*;/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const values = [...m[2].matchAll(/"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'/g)].map(
      (mm) => (mm[1] !== undefined ? mm[1] : mm[2]),
    );
    if (values.length) out[m[1]] = values;
  }
  return out;
}

function extract(filePath, designIntent) {
  const src = fs.readFileSync(filePath, "utf8");

  // All exported components in this file (forwardRef, function, or compound namespace).
  const names = [];
  const re = /export (?:const|function) (\w+)/g;
  let m;
  while ((m = re.exec(src)) !== null) names.push(m[1]);
  if (!names.length) return [];

  // The file's (single) cva definition, if any.
  const cvaMatch = src.match(/const (\w+)\s*=\s*cva\(/);
  const cvaVar = cvaMatch ? cvaMatch[1] : null;
  const cvaVariants = cvaVar ? parseVariants(blockAfter(src, "variants")) : {};
  const cvaDefaults = cvaVar ? parseFlat(blockAfter(src, "defaultVariants")) : {};

  // Which component's Props consumes this cva? Fall back to the first export.
  const cvaOwner = cvaVar
    ? names.find((n) =>
        new RegExp(`interface ${n}Props[\\s\\S]*?VariantProps<typeof ${cvaVar}>`).test(src),
      ) ?? names[0]
    : null;

  // vanilla-extract recipe defaults live in the sibling <Name>.css.ts.
  const base = path.basename(filePath, ".tsx");
  const cssTsPath = path.join(path.dirname(filePath), `${base}.css.ts`);
  const cssDefaults = fs.existsSync(cssTsPath)
    ? parseFlat(blockAfter(fs.readFileSync(cssTsPath, "utf8"), "defaultVariants"))
    : {};

  return names.map((name) => {
    const propsBlock = interfaceBlock(src, name);
    const propsVariants = propsBlock ? parsePropsUnions(propsBlock) : {};
    const intent = designIntent[name] || {};
    return {
      name,
      variants: name === cvaOwner ? { ...cvaVariants, ...propsVariants } : { ...propsVariants },
      defaultVariants: name === cvaOwner ? cvaDefaults : cssDefaults,
      tokenBindings: intent.tokenBindings || {},
      layout: intent.layout || {},
    };
  });
}

/** Load the authored design-intent half (contract/design-intent.json). */
function loadDesignIntent() {
  if (!fs.existsSync(designIntentPath)) return {};
  return JSON.parse(fs.readFileSync(designIntentPath, "utf8"));
}

const designIntent = loadDesignIntent();

const components = fs
  .readdirSync(componentsDir)
  .filter((f) => f.endsWith(".tsx") && !f.endsWith(".stories.tsx"))
  .flatMap((f) => extract(path.join(componentsDir, f), designIntent))
  .sort((a, b) => a.name.localeCompare(b.name));

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "catalogs.json"),
  JSON.stringify({ components }, null, 2) + "\n",
);

console.log(`catalogs.json: ${components.length} components → dist-catalogs/catalogs.json`);
for (const c of components) {
  const v = Object.entries(c.variants)
    .map(([k, vals]) => `${k}=[${vals.join("|")}]`)
    .join(", ");
  console.log(`  ${c.name}${v ? ` · ${v}` : ""}`);
}
