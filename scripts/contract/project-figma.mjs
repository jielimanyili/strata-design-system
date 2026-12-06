#!/usr/bin/env node
// scripts/contract/project-figma.mjs — Loop 2 deploy step (contract → Figma).
// From the deployed contract (tokens/*.json + catalogs.json) generate the
// write-to-canvas PLAN (figma-projection/figma-plan.json + figma-plan.md).
// With --mcp and an OAuth bearer token, it also attempts the actual MCP write
// (adaptive: lists tools and finds the write-to-canvas tool first).
//
// Today (per docs/figma-integration.md) this is an on-demand, human-triggered
// step: the plan is what a designer/dev feeds the Figma MCP agent. CI-automated
// CD is the target architecture, not yet stable.

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, PKG, loadJson, loadCatalog } from "./lib.mjs";

const OUT_DIR = path.join(ROOT, "figma-projection");
const MCP = "https://mcp.figma.com/mcp";
const PROTOCOL_VERSION = "2025-06-18";

function walkTokens(node, parts = [], out = []) {
  if (node && typeof node === "object" && "value" in node) {
    out.push({ path: parts.join("."), value: node.value });
    return out;
  }
  for (const [k, v] of Object.entries(node || {})) walkTokens(v, [...parts, k], out);
  return out;
}

function figmaType(parts) {
  const p = parts.join(".");
  if (p.startsWith("color")) return "COLOR";
  if (p.startsWith("shadow")) return "STRING";
  if (p.startsWith("font.sans") || p.startsWith("font.mono") || p.startsWith("font.numeric")) return "STRING";
  if (p.startsWith("motion.easing")) return "STRING";
  return "FLOAT";
}

function buildVariables() {
  const light = walkTokens(loadJson(path.join(PKG, "tokens", "light.json")));
  const darkMap = new Map(walkTokens(loadJson(path.join(PKG, "tokens", "dark.json"))).map((t) => [t.path, t.value]));
  return light.map((t) => ({
    name: t.path,
    type: figmaType(t.path.split(".")),
    valuesByMode: { Light: t.value, Dark: darkMap.get(t.path) ?? t.value },
  }));
}

function buildComponents(catalog) {
  return (catalog.components || []).map((c) => ({
    name: c.name,
    properties: Object.entries(c.variants || {}).map(([name, options]) => ({
      name,
      type: "VARIANT",
      options,
      default: (c.defaultVariants || {})[name],
    })),
    bindings: Object.entries(c.tokenBindings || {}).map(([slot, token]) => ({ slot, variable: token })),
    layout: c.layout || {},
  }));
}

export function buildFigmaPlan(catalog) {
  return {
    schemaVersion: 1,
    library: "Strata",
    variables: buildVariables(),
    components: buildComponents(catalog),
  };
}

function renderMarkdown(plan) {
  const lines = [
    "# Figma projection — write-to-canvas plan",
    "",
    "Generated from the deployed contract (`tokens/*.json` + `catalogs.json`).",
    "Feed this to the Figma MCP agent (`write_to_canvas`) to project the contract back to Figma.",
    "",
    `- **Library:** ${plan.library}`,
    `- **Variables:** ${plan.variables.length}`,
    `- **Components:** ${plan.components.length}`,
    "",
    "## Variables",
    "",
    "| Name | Type | Light | Dark |",
    "|---|---|---|---|",
    ...plan.variables.map((v) => `| \`${v.name}\` | ${v.type} | \`${v.valuesByMode.Light}\` | \`${v.valuesByMode.Dark}\` |`),
    "",
    "## Components",
    "",
  ];
  for (const c of plan.components) {
    lines.push(`### ${c.name}`);
    if (c.properties.length) {
      lines.push("", "| Property | Type | Options | Default |", "|---|---|---|---|");
      for (const p of c.properties) lines.push(`| ${p.name} | ${p.type} | ${p.options.join(", ")} | ${p.default ?? "—"} |`);
    } else {
      lines.push("", "_No variant properties._");
    }
    if (c.bindings.length) {
      lines.push("", "| Binding | Variable |", "|---|---|");
      for (const b of c.bindings) lines.push(`| ${b.slot} | \`${b.variable}\` |`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

// ---- MCP (streamable HTTP) helpers — only used with --mcp + bearer token ----
async function mcpRpc(sessionId, bearer, method, params, id) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const res = await fetch(MCP, {
    method: "POST",
    headers,
    body: JSON.stringify({ jsonrpc: "2.0", id: id ?? null, method, params: params ?? {} }),
  });
  const sid = res.headers.get("Mcp-Session-Id");
  const text = await res.text();
  const messages = [];
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("text/event-stream")) {
    for (const line of text.split("\n")) {
      if (line.startsWith("data: ")) { try { messages.push(JSON.parse(line.slice(6))); } catch {} }
    }
  } else { try { messages.push(JSON.parse(text)); } catch {} }
  return { ok: res.ok, status: res.status, sessionId: sid, messages };
}

async function mcpWrite(bearer, plan) {
  const init = await mcpRpc(null, bearer, "initialize", {
    protocolVersion: PROTOCOL_VERSION,
    capabilities: {},
    clientInfo: { name: "strata-project-figma", version: "0.0.1" },
  }, 1);
  if (!init.ok) return { ok: false, error: `initialize failed (HTTP ${init.status})` };
  await mcpRpc(init.sessionId, bearer, "notifications/initialized", {}, undefined);
  const list = await mcpRpc(init.sessionId, bearer, "tools/list", {}, 2);
  const listMsg = list.messages.find((m) => m.id === 2);
  const tools = listMsg?.result?.tools || [];
  const writeTool = tools.find((t) => /write.*canvas|write.*design|code.*canvas/i.test(t.name));
  if (!writeTool) {
    return { ok: false, error: `no write-to-canvas tool found (tools: ${tools.map((t) => t.name).join(", ") || "none"})` };
  }
  const schema = writeTool.inputSchema || {};
  const required = schema.required || [];
  const argName = required.length === 1 ? required[0] : "design";
  const call = await mcpRpc(init.sessionId, bearer, "tools/call", {
    name: writeTool.name,
    arguments: { [argName]: plan },
  }, 3);
  const callMsg = call.messages.find((m) => m.id === 3);
  return callMsg?.error
    ? { ok: false, error: JSON.stringify(callMsg.error) }
    : { ok: true, tool: writeTool.name, result: callMsg?.result };
}

function parseArgs(argv) {
  const out = { mcp: false, bearer: null };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--bearer" && argv[i + 1]) out.bearer = argv[++i];
    else if (a === "--mcp") out.mcp = true;
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv);
  const catalog = loadCatalog();
  const plan = buildFigmaPlan(catalog);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, "figma-plan.json"), JSON.stringify(plan, null, 2) + "\n");
  fs.writeFileSync(path.join(OUT_DIR, "figma-plan.md"), renderMarkdown(plan));
  console.log(`v figma-projection/figma-plan.json (${plan.variables.length} variables, ${plan.components.length} components)`);
  console.log(`v figma-projection/figma-plan.md`);

  if (args.mcp) {
    const bearer = args.bearer || process.env.FIGMA_OAUTH_TOKEN;
    if (!bearer) {
      console.error("x --mcp requires --bearer <token> or FIGMA_OAUTH_TOKEN");
      process.exit(1);
    }
    console.log("\n-> Attempting MCP write-to-canvas…");
    const result = await mcpWrite(bearer, plan);
    if (!result.ok) console.log(`x ${result.error}`);
    else console.log(`✓ ${result.tool}: ${JSON.stringify(result.result).slice(0, 500)}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => { console.error("x failed:", err?.message || err); process.exit(1); });
}

export default { buildFigmaPlan, renderMarkdown };
