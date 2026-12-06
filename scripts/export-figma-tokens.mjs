#!/usr/bin/env node
// scripts/export-figma-tokens.mjs
//
// Convert Strata token JSON (Style Dictionary format: { value }) into Tokens
// Studio import JSON ({ value, type }) so the tokens behind strata.css can be
// loaded into Figma via the free "Tokens Studio for Figma" plugin.
//
//   node scripts/export-figma-tokens.mjs
//
// Outputs (in figma-tokens/):
//   • strata-light.json + strata-dark.json — one file per set ("multiple files"
//     mode: the filename is the set name; select BOTH files on import).
//   • strata-tokens.json — a single combined file whose top-level keys are the
//     set names ("single file" mode: import this one file alone).
// In Figma: Tokens Studio plugin -> Import -> choose either the two files or
// the combined file -> (optional) Sync to variables.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const TOKENS = join(ROOT, 'packages/strata-ui/tokens');
const OUT = join(ROOT, 'figma-tokens');

function typeForPath(parts) {
  const p = parts.join('.');
  if (p.startsWith('color')) return 'color';
  if (p.startsWith('space')) return 'spacing';
  if (p.startsWith('radius')) return 'borderRadius';
  if (p.startsWith('shadow')) return 'boxShadow';
  if (p.startsWith('font')) {
    if (/size/.test(p)) return 'fontSizes';
    if (/weight/.test(p)) return 'fontWeights';
    if (/lineHeight/.test(p)) return 'lineHeights';
    return 'fontFamilies';
  }
  if (p.startsWith('motion')) {
    if (/duration/.test(p)) return 'duration';
    if (/easing/.test(p)) return 'cubicBezier';
  }
  return 'other';
}

function convert(node, parts = []) {
  if (node && typeof node === 'object' && 'value' in node) {
    return { value: node.value, type: node.type || typeForPath(parts) };
  }
  const out = {};
  for (const [k, v] of Object.entries(node)) out[k] = convert(v, [...parts, k]);
  return out;
}

function main() {
  mkdirSync(OUT, { recursive: true });
  const combined = {
    $metadata: { tokenSetOrder: ['strata-light', 'strata-dark'] },
  };
  for (const [name, file] of [['strata-light', 'light.json'], ['strata-dark', 'dark.json']]) {
    const src = JSON.parse(readFileSync(join(TOKENS, file), 'utf8'));
    const out = convert(src);
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify(out, null, 2) + '\n');
    combined[name] = out;
    console.log(`v figma-tokens/${name}.json`);
  }
  writeFileSync(join(OUT, 'strata-tokens.json'), JSON.stringify(combined, null, 2) + '\n');
  console.log(`v figma-tokens/strata-tokens.json (single-file import: top-level keys = set names)`);
  console.log('\nNext: in Figma -> "Tokens Studio for Figma" plugin -> Import ->');
  console.log('  EITHER select strata-light.json + strata-dark.json together');
  console.log('  OR     select strata-tokens.json alone.');
}

main();
