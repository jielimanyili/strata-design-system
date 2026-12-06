#!/usr/bin/env node
// scripts/fetch-figma.mjs
//
// Extract a Figma design into the repo: node tree + colors via REST (PAT), and
// variable *definitions* via the Figma MCP server (OAuth) when a token is set.
//
// Why both paths:
//   - REST document/nodes -> works with FIGMA_PERSONAL_ACCESS_TOKEN (free plan OK).
//   - REST variables      -> needs `file_variables:read`, a paid-plan scope NOT
//                            offered on the free Starter plan (PAT can never get it).
//   - MCP get_design_context / get_variable_defs -> uses OAuth (mcp:connect) and
//                            reads variables via your own account permissions.
//
// Usage:
//   node scripts/fetch-figma.mjs <figma-url> [--node 0-1] [--out figma-extract]
//   FIGMA_OAUTH_TOKEN=... node scripts/fetch-figma.mjs <figma-url>  # resolve names too
//
// No dependencies; Node >= 18 (global fetch).

import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const REST = 'https://api.figma.com/v1';
const MCP = 'https://mcp.figma.com/mcp';
const PROTOCOL_VERSION = '2025-06-18';

function loadEnvFile() {
  const p = join(ROOT, '.env');
  const out = {};
  if (!existsSync(p)) return out;
  for (const raw of readFileSync(p, 'utf8').split('\n')) {
    const m = raw.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[m[1]] = v;
  }
  return out;
}

const env = loadEnvFile();
const PAT = process.env.FIGMA_PERSONAL_ACCESS_TOKEN || env.FIGMA_PERSONAL_ACCESS_TOKEN;
const OAUTH = process.env.FIGMA_OAUTH_TOKEN;

function parseArgs(argv) {
  const out = { url: null, fileKey: null, nodeId: null, outDir: 'figma-extract' };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--node' && argv[i + 1]) out.nodeId = argv[++i];
    else if (a === '--file' && argv[i + 1]) out.fileKey = argv[++i];
    else if (a === '--out' && argv[i + 1]) out.outDir = argv[++i];
    else if (a.startsWith('https://')) out.url = a;
  }
  if (out.url) {
    const fm = out.url.match(/figma\.com\/(?:design|file)\/([A-Za-z0-9_-]+)/);
    if (fm) out.fileKey = fm[1];
    const nm = out.url.match(/[?&]node-id=([^&]+)/);
    if (nm && !out.nodeId) out.nodeId = decodeURIComponent(nm[1]);
  }
  return out;
}

function hex(c) {
  const to2 = (n) => Math.round(n * 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${to2(c.r)}${to2(c.g)}${to2(c.b)}` + (c.a !== undefined && c.a < 1 ? to2(c.a) : '');
}

function colorFromFill(fill) {
  if (fill?.type === 'SOLID' && fill.color) return hex(fill.color);
  return null;
}

function collectAliases(node) {
  const found = [];
  const scan = (v, path) => {
    if (!v || typeof v !== 'object') return;
    if (v.type === 'VARIABLE_ALIAS' && v.id) found.push({ path, id: v.id });
    else for (const [k, val] of Object.entries(v)) scan(val, path ? `${path}.${k}` : k);
  };
  scan(node.boundVariables, 'boundVariables');
  return found;
}

function walk(node, out, variableHits) {
  const fill = node.fills?.[0] ? colorFromFill(node.fills[0]) : null;
  const bg = node.background?.[0] ? colorFromFill(node.background[0]) : null;
  const bbox = node.absoluteBoundingBox;
  const bounds = bbox ? `${Math.round(bbox.width)}x${Math.round(bbox.height)} @ (${Math.round(bbox.x)},${Math.round(bbox.y)})` : '-';
  const aliases = collectAliases(node);
  if (aliases.length) variableHits.push({ id: node.id, name: node.name, aliases });
  out.push({ id: node.id, name: node.name, type: node.type, bounds, fill: fill || bg || null, aliases });
  for (const child of node.children || []) walk(child, out, variableHits);
}

function summarize(rows, variableHits) {
  const lines = ['| Node | Type | Bounds | Fill | Variable alias |', '|---|---|---|---|---|'];
  for (const r of rows) {
    const alias = r.aliases.length ? r.aliases.map((a) => `\`${a.id.split('/').pop()}\` (${a.path})`).join('; ') : '-';
    lines.push(`| ${r.name} (\`${r.id}\`) | ${r.type} | ${r.bounds} | ${r.fill || '-'} | ${alias} |`);
  }
  if (variableHits.length) {
    lines.push('', 'Variable bindings:');
    for (const h of variableHits) for (const a of h.aliases) lines.push(`- ${h.name} (\`${h.id}\`): ${a.path} -> \`${a.id}\``);
  } else lines.push('', '_No variable bindings in this node._');
  return lines.join('\n');
}

async function restGet(path, token) {
  const res = await fetch(`${REST}${path}`, { headers: { 'X-Figma-Token': token } });
  const body = await res.text();
  if (!res.ok) {
    let msg = body;
    try { msg = JSON.parse(body).message || body; } catch {}
    return { ok: false, status: res.status, body: msg };
  }
  return { ok: true, status: res.status, json: JSON.parse(body) };
}

// ---- MCP (streamable HTTP) helpers -- only used when OAUTH token is set ----
function mcpHeaders(sessionId) {
  const h = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
  if (sessionId) h['Mcp-Session-Id'] = sessionId;
  if (OAUTH) h.Authorization = `Bearer ${OAUTH}`;
  return h;
}

async function mcpRpc(sessionId, method, params, id) {
  const res = await fetch(MCP, {
    method: 'POST',
    headers: mcpHeaders(sessionId),
    body: JSON.stringify({ jsonrpc: '2.0', id: id ?? null, method, params: params ?? {} }),
  });
  const sid = res.headers.get('Mcp-Session-Id');
  const text = await res.text();
  const messages = [];
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('text/event-stream')) {
    for (const line of text.split('\n')) {
      if (line.startsWith('data: ')) { try { messages.push(JSON.parse(line.slice(6))); } catch {} }
    }
  } else { try { messages.push(JSON.parse(text)); } catch {} }
  return { ok: res.ok, status: res.status, sessionId: sid, messages };
}

async function mcpResolveVariables(fileKey, nodeId) {
  const init = await mcpRpc(null, 'initialize', { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: { name: 'strata-fetch-figma', version: '0.0.1' } }, 1);
  const sid = init.sessionId;
  const initMsg = init.messages.find((m) => m.id === 1);
  if (!init.ok || initMsg?.error) {
    return { ok: false, error: `MCP initialize failed (HTTP ${init.status}): ${JSON.stringify(initMsg?.error || init.messages[0])}` };
  }
  await mcpRpc(sid, 'notifications/initialized', {}, undefined);
  const results = {};
  for (const [tool, args] of [['get_variable_defs', { nodeId }], ['get_design_context', { nodeId }]]) {
    const call = await mcpRpc(sid, 'tools/call', { name: tool, arguments: args }, 2);
    const resp = call.messages.find((m) => m.id === 2);
    results[tool] = !call.ok || resp?.error
      ? { ok: false, error: `HTTP ${call.status} ${JSON.stringify(resp?.error || '')}` }
      : { ok: true, result: resp?.result };
  }
  return { ok: true, results };
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.fileKey) { console.error('Usage: node scripts/fetch-figma.mjs <figma-url> [--node 0-1] [--out figma-extract]'); process.exit(1); }
  if (!PAT) { console.error('Missing FIGMA_PERSONAL_ACCESS_TOKEN (set it in .env).'); process.exit(1); }

  const outDir = join(ROOT, args.outDir);
  mkdirSync(outDir, { recursive: true });
  console.log(`-> Figma file ${args.fileKey}${args.nodeId ? ` node ${args.nodeId}` : ''}`);

  const doc = await restGet(`/files/${args.fileKey}`, PAT);
  if (!doc.ok) { console.error(`x REST document failed (HTTP ${doc.status}): ${doc.body}`); process.exit(1); }
  const fileName = (doc.json.name || 'figma-file').replace(/[^\w-]+/g, '-');
  const slug = `${fileName}.${args.fileKey.slice(0, 8)}`;
  writeFileSync(join(outDir, `${slug}.document.json`), JSON.stringify(doc.json, null, 2));
  console.log(`v document -> ${args.outDir}/${slug}.document.json`);

  let nodeJson = null;
  if (args.nodeId) {
    const nodes = await restGet(`/files/${args.fileKey}/nodes?ids=${args.nodeId}`, PAT);
    if (nodes.ok) {
      nodeJson = nodes.json;
      writeFileSync(join(outDir, `${slug}.node-${args.nodeId.replace(/:/g, '-')}.json`), JSON.stringify(nodes.json, null, 2));
      console.log(`v node ${args.nodeId} -> ${args.outDir}/${slug}.node-${args.nodeId.replace(/:/g, '-')}.json`);
    } else console.log(`! node fetch failed (HTTP ${nodes.status}): ${nodes.body}`);
  }

  const rows = []; const variableHits = [];
  const target = (nodeJson?.nodes?.[args.nodeId]?.document) || doc.json.document;
  walk(target || doc.json.document, rows, variableHits);
  const md = [`# Figma extraction - ${doc.json.name || args.fileKey}`, '',
    `- **File key:** \`${args.fileKey}\``, `- **Node:** \`${args.nodeId || '(whole document)'}\``,
    `- **Last modified:** ${doc.json.lastModified || '-'}`, '', summarize(rows, variableHits), ''].join('\n');
  writeFileSync(join(outDir, `${slug}.extract.md`), md);
  console.log(`v summary -> ${args.outDir}/${slug}.extract.md`);

  if (OAUTH) {
    console.log('\n-> Resolving variable names via Figma MCP (OAuth)...');
    const vr = await mcpResolveVariables(args.fileKey, args.nodeId || '0:0');
    if (!vr.ok) { console.log(`x ${vr.error}`); }
    else {
      for (const [tool, r] of Object.entries(vr.results)) console.log(`  ${tool}: ${r.ok ? 'ok' : r.error}`);
      writeFileSync(join(outDir, `${slug}.variables.json`), JSON.stringify(vr.results, null, 2));
      console.log(`v variables -> ${args.outDir}/${slug}.variables.json`);
    }
  } else {
    console.log('\n! Variable *names* not resolved - set FIGMA_OAUTH_TOKEN (or sign in to the Figma MCP in VS Code) to enable the MCP path.');
    console.log('  The free-plan PAT cannot read variables (file_variables:read is paid-only).');
  }
}

main().catch((err) => { console.error('x failed:', err?.message || err); process.exit(1); });
