#!/usr/bin/env node
// scripts/test-figma-mcp.mjs
//
// End-to-end connectivity test for the Figma remote MCP server
// (https://mcp.figma.com/mcp), configured in ../.vscode/mcp.json.
//
// What it proves:
//   1. The endpoint is reachable and speaks the MCP streamable-HTTP protocol.
//   2. Auth works (OAuth access token via Authorization: Bearer).
//   3. The full handshake succeeds: initialize -> notifications/initialized -> tools/list.
//   4. Optionally lists the tools the server exposes.
//
// NOTE: the remote Figma MCP server is OAuth-only (scope "mcp:connect"). Figma
// personal access tokens (figd_..., X-Figma-Token) are NOT accepted here — they
// work for the REST API, not the MCP server.
//
// Usage:
//   node scripts/test-figma-mcp.mjs --bearer <oauth_access_token>
//   node scripts/test-figma-mcp.mjs --bearer <oauth_access_token> --list-tools
//
// No dependencies; requires Node >= 18 (global fetch).

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const ENDPOINT = 'https://mcp.figma.com/mcp';
const PROTOCOL_VERSION = '2025-06-18';

const HELP = `test-figma-mcp.mjs — connectivity + handshake test for the Figma remote MCP server

The remote server (https://mcp.figma.com/mcp) authenticates with OAuth only —
scope "mcp:connect" (Authorization: Bearer <access_token>). Figma personal
access tokens (figd_... via X-Figma-Token) are NOT accepted here.

Usage:
  node scripts/test-figma-mcp.mjs --bearer <oauth_access_token>
  node scripts/test-figma-mcp.mjs --bearer <oauth_access_token> --list-tools

The token is read from, in priority order:
  1. --bearer flag
  2. FIGMA_OAUTH_TOKEN env var

Tip: the easiest way to get an OAuth token is a supported MCP client (VS Code,
Cursor, Claude Code) — it performs the browser sign-in for you. This repo
already has .vscode/mcp.json configured; sign in in the MCP panel, then ask
the agent to run the "whoami" tool.
`;

// Minimal .env loader (no dotenv dependency).
function loadEnvDotFile() {
  const p = join(ROOT, '.env');
  if (!existsSync(p)) return {};
  const out = {};
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[m[1]] = v;
  }
  return out;
}

function parseArgs(argv) {
  const out = { bearer: null, listTools: false, help: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--bearer' && argv[i + 1]) out.bearer = argv[++i];
    else if (a === '--list-tools') out.listTools = true;
    else if (a === '--help' || a === '-h') out.help = true;
  }
  return out;
}

function buildHeaders(sessionId, token, bearer) {
  const h = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  };
  if (sessionId) h['Mcp-Session-Id'] = sessionId;
  // The remote server is OAuth-only (mcp:connect); personal access tokens
  // (X-Figma-Token) are rejected, so only the Bearer path is wired up.
  if (bearer) h['Authorization'] = `Bearer ${bearer}`;
  return h;
}

// Streamable HTTP can answer with application/json (single object) or
// text/event-stream (SSE). Return every JSON-RPC message in the body.
function parseBody(text, contentType) {
  if ((contentType || '').includes('text/event-stream')) {
    const messages = [];
    let dataLines = [];
    for (const line of text.split(/\r?\n/)) {
      if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
      else if (line === '') {
        if (dataLines.length) messages.push(JSON.parse(dataLines.join('\n')));
        dataLines = [];
      }
    }
    if (dataLines.length) messages.push(JSON.parse(dataLines.join('\n')));
    return messages;
  }
  if (!text) return [];
  return [JSON.parse(text)];
}

async function rpc(sessionId, token, bearer, method, params, id) {
  const body = { jsonrpc: '2.0', method };
  if (id !== undefined) body.id = id;
  if (params !== undefined) body.params = params;

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: buildHeaders(sessionId, token, bearer),
    body: JSON.stringify(body),
  });

  const newSessionId = res.headers.get('Mcp-Session-Id') || sessionId;
  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();

  if (!res.ok) {
    return { ok: false, status: res.status, sessionId: newSessionId, contentType, body: text, messages: [] };
  }
  let messages;
  try {
    messages = parseBody(text, contentType);
  } catch {
    return { ok: false, status: res.status, sessionId: newSessionId, contentType, body: text, messages: [] };
  }
  return { ok: true, status: res.status, sessionId: newSessionId, contentType, body: text, messages };
}

function findResponse(messages, id) {
  return messages.find((m) => m.id === id && (m.result !== undefined || m.error !== undefined));
}

function summarizeToolList(tools) {
  return (tools || []).map((t) => ({ name: t.name, description: (t.description || '').split('\n')[0] }));
}

async function main() {
  const argv = parseArgs(process.argv);
  if (argv.help) {
    console.log(HELP);
    process.exit(0);
  }

  const env = { ...process.env, ...loadEnvDotFile() };
  const bearer = argv.bearer || env.FIGMA_OAUTH_TOKEN || '';
  const authed = Boolean(bearer);

  console.log('Figma MCP test');
  console.log(`  endpoint  : ${ENDPOINT}`);
  console.log(`  protocol  : MCP ${PROTOCOL_VERSION} (streamable HTTP)`);
  console.log(`  auth      : ${authed ? 'OAuth Bearer (mcp:connect)' : 'NONE — unauthenticated probe'}`);
  console.log('');

  if (!authed) {
    // Prove the endpoint is reachable and discover how it wants auth.
    const probe = await rpc(null, null, null, 'initialize', {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'strata-figma-mcp-test', version: '0.0.1' },
    }, 1);

    console.log(`[1] initialize (unauthenticated) → HTTP ${probe.status}`);
    if (probe.status === 401 || probe.status === 403) {
      console.log('    ✔ endpoint reachable; server requires authentication.');
      console.log('    Response body: ' + probe.body.trim());
      console.log('');
      console.log('    The remote server is OAuth-only (scope "mcp:connect").');
      console.log('    Figma personal access tokens are NOT accepted here (they are for the REST API).');
      console.log('');
      console.log('    To complete the authenticated handshake from the CLI:');
      console.log('      node scripts/test-figma-mcp.mjs --bearer <oauth_access_token>');
      console.log('');
      console.log('    Easiest path: use a supported MCP client (VS Code, Cursor, Claude Code).');
      console.log('    VS Code reads .vscode/mcp.json, performs the OAuth browser sign-in for you, and');
      console.log('    stores the token in its credential store — then the agent can call "whoami".');
      process.exit(0);
    }
    console.log('    (unexpected response)');
    console.log(`    content-type: ${probe.contentType}`);
    console.log(`    body: ${probe.body.slice(0, 500)}`);
    process.exit(1);
  }

  // 1) initialize
  const init = await rpc(null, null, bearer, 'initialize', {
    protocolVersion: PROTOCOL_VERSION,
    capabilities: {},
    clientInfo: { name: 'strata-figma-mcp-test', version: '0.0.1' },
  }, 1);
  if (!init.ok) {
    console.log(`[1] initialize → HTTP ${init.status}`);
    console.log(`    body: ${init.body.slice(0, 500)}`);
    process.exit(1);
  }
  const initResp = findResponse(init.messages, 1);
  const sessionId = init.sessionId;
  console.log(`[1] initialize → HTTP ${init.status}`);
  console.log(`    Mcp-Session-Id: ${sessionId || '(none — stateless)'}`);
  console.log(`    server: ${JSON.stringify(initResp?.result?.serverInfo || {})}`);
  if (initResp?.error) {
    console.log(`    error: ${JSON.stringify(initResp.error)}`);
    process.exit(1);
  }

  // 2) notifications/initialized (no id, no response expected)
  const notif = await rpc(sessionId, null, bearer, 'notifications/initialized', {}, undefined);
  console.log(`[2] notifications/initialized → HTTP ${notif.status}`);

  // 3) tools/list
  const list = await rpc(sessionId, null, bearer, 'tools/list', {}, 2);
  if (!list.ok) {
    console.log(`[3] tools/list → HTTP ${list.status}`);
    console.log(`    body: ${list.body.slice(0, 500)}`);
    process.exit(1);
  }
  const listResp = findResponse(list.messages, 2);
  if (listResp?.error) {
    console.log(`[3] tools/list → error: ${JSON.stringify(listResp.error)}`);
    process.exit(1);
  }
  const tools = listResp?.result?.tools || [];
  console.log(`[3] tools/list → HTTP ${list.status} — ${tools.length} tools`);

  if (argv.listTools) {
    console.log('');
    console.log('Tools:');
    for (const t of summarizeToolList(tools)) {
      console.log(`  • ${t.name}${t.description ? ' — ' + t.description : ''}`);
    }
  } else {
    const names = tools.map((t) => t.name).join(', ');
    console.log(`    names: ${names || '(none)'}`);
  }

  // 4) Optional sanity call: whoami (identity) if the server exposes it.
  const getMe = tools.find((t) => t.name === 'whoami' || t.name === 'get_me');
  if (getMe) {
    const me = await rpc(sessionId, null, bearer, 'tools/call', { name: getMe.name, arguments: {} }, 3);
    const meResp = findResponse(me.messages, 3);
    console.log(`[4] tools/call ${getMe.name} → HTTP ${me.status}`);
    const content = meResp?.result?.content;
    if (content) console.log(`    result: ${JSON.stringify(content).slice(0, 500)}`);
    else if (meResp?.error) console.log(`    error: ${JSON.stringify(meResp.error)}`);
  }

  console.log('');
  console.log('✔ Figma MCP handshake succeeded.');
}

main().catch((err) => {
  console.error('✖ test failed:', err?.message || err);
  process.exit(1);
});
