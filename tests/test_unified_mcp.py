import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class UnifiedMcpTests(unittest.TestCase):
    def test_unified_mcp_syntax(self):
        res = subprocess.run(['node', '--check', str(ROOT / 'unified-mcp.mjs')], capture_output=True, text=True)
        self.assertEqual(res.returncode, 0, msg=f'unified-mcp.mjs syntax error: {res.stderr}')

    def test_cli_arg_parsing_and_backend_arg_builders(self):
        if not (ROOT / 'node_modules' / '@modelcontextprotocol' / 'sdk').exists():
            self.skipTest('@modelcontextprotocol/sdk not installed in this checkout')

        script = r"""
import assert from 'node:assert/strict';
import {
  parseCliArgs,
  buildPlaywrightArgs,
  buildDevtoolsArgs,
  parseDurationMs,
  parseExtraArgs,
  prefixDevtoolsTools,
  mergeToolCatalog,
} from './unified-mcp.mjs';

assert.equal(parseDurationMs('5m'), 300_000);
assert.equal(parseDurationMs('90s'), 90_000);
assert.equal(parseDurationMs('2h'), 7_200_000);
assert.deepEqual(parseExtraArgs('--memoryDebugging --chrome-arg="--lang=en"'), ['--memoryDebugging', '--chrome-arg=--lang=en']);
assert.deepEqual(parseExtraArgs('["--memoryDebugging", "--categoryExtensions"]'), ['--memoryDebugging', '--categoryExtensions']);

const cfg = parseCliArgs([
  '--host', '127.0.0.1',
  '--port', '18920',
  '--cdp-endpoint', 'http://127.0.0.1:19222',
  '--cdp-timeout', '30000',
  '--shared-browser-context',
  '--caps', 'vision,pdf',
  '--output-dir', '/var/tmp/playwright-mcp',
  '--output-max-size', '104857600',
  '--allowed-hosts', '*',
], {
  DEVTOOLS_EXTRA_ARGS: '--memoryDebugging',
});

assert.equal(cfg.host, '127.0.0.1');
assert.equal(cfg.port, 18920);
assert.deepEqual(cfg.allowedHosts, ['*']);
assert.equal(cfg.cdpEndpoint, 'http://127.0.0.1:19222');
assert.equal(cfg.outputDir, '/var/tmp/playwright-mcp');

const pwArgs = buildPlaywrightArgs(cfg);
assert.ok(!pwArgs.includes('--host'));
assert.ok(!pwArgs.includes('--port'));
assert.ok(!pwArgs.includes('--allowed-hosts'));
assert.ok(pwArgs.includes('--cdp-endpoint'));
assert.ok(pwArgs.includes('http://127.0.0.1:19222'));
assert.ok(pwArgs.includes('--shared-browser-context'));
assert.ok(pwArgs.includes('--output-dir'));

const dtArgs = buildDevtoolsArgs(cfg);
assert.ok(dtArgs.includes('--browserUrl=http://127.0.0.1:19222'));
assert.ok(dtArgs.includes('--idleTimeout=5m'));
assert.ok(dtArgs.includes('--no-usage-statistics'));
assert.ok(dtArgs.includes('--no-performance-crux'));
assert.ok(dtArgs.includes('--backgroundNewPages'));
assert.ok(dtArgs.includes('--no-category-input'));
assert.ok(dtArgs.includes('--categoryNetworkMocks'));
assert.ok(dtArgs.includes('--screenshotFormat=webp'));
assert.ok(dtArgs.includes('--screenshotMaxWidth=1280'));
assert.ok(dtArgs.includes('--filesystemRoot=/var/tmp/playwright-mcp'));
assert.ok(dtArgs.includes('--memoryDebugging'));

const prefixed = prefixDevtoolsTools([{ name: 'list_pages', description: 'List open tabs', inputSchema: { type: 'object' } }]);
assert.equal(prefixed[0].name, 'devtools_list_pages');
assert.equal(prefixed[0].description, '[Chrome DevTools] List open tabs');

const merged = mergeToolCatalog(
  [{ name: 'browser_snapshot' }, { name: 'devtools_list_pages' }],
  prefixed,
);
assert.equal(merged.length, 2);
console.log('ARG_AND_CATALOG_OK');
"""
        res = subprocess.run(['node', '--input-type=module', '-e', script], cwd=str(ROOT), capture_output=True, text=True)
        self.assertEqual(res.returncode, 0, msg=f'stdout={res.stdout}\nstderr={res.stderr}')
        self.assertIn('ARG_AND_CATALOG_OK', res.stdout)

    def test_end_to_end_dynamic_merge_lazy_spawn_idle_teardown_and_degradation(self):
        if not (ROOT / 'node_modules' / '@modelcontextprotocol' / 'sdk').exists():
            self.skipTest('@modelcontextprotocol/sdk not installed in this checkout')

        script = r"""
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { parseCliArgs, startUnifiedServer } from './unified-mcp.mjs';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unified-mcp-test-'));
const mockServerPath = path.join(tmpDir, 'mock-stdio-mcp.mjs');
fs.writeFileSync(mockServerPath, `
import { Server } from '${path.join(process.cwd(), 'node_modules/@modelcontextprotocol/sdk/dist/esm/server/index.js')}';
import { StdioServerTransport } from '${path.join(process.cwd(), 'node_modules/@modelcontextprotocol/sdk/dist/esm/server/stdio.js')}';
import { ListToolsRequestSchema, CallToolRequestSchema } from '${path.join(process.cwd(), 'node_modules/@modelcontextprotocol/sdk/dist/esm/types.js')}';

const mode = process.argv[2];
if (mode === 'fail') process.exit(2);

const tools = mode === 'pw'
  ? [{ name: 'browser_echo', description: 'PW echo', inputSchema: { type: 'object', properties: { msg: { type: 'string' } } } }]
  : [{ name: 'list_pages', description: 'DT pages', inputSchema: { type: 'object', properties: { tag: { type: 'string' } } } }];

const server = new Server({ name: 'mock-' + mode, version: '1.0.0' }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));
server.setRequestHandler(CallToolRequestSchema, async (req) => ({
  content: [{ type: 'text', text: JSON.stringify({ backend: mode, name: req.params.name, args: req.params.arguments }) }],
}));
await server.connect(new StdioServerTransport());
`);

// 1. Happy path: dynamic merge, lazy spawn, routing, idle backend teardown
const cfg = parseCliArgs([
  '--host', '127.0.0.1',
  '--port', '0',
  '--allowed-hosts', '*',
  '--devtools-idle-timeout', '300ms',
  '--playwright-idle-timeout', '500ms',
]);
const srv = await startUnifiedServer(cfg, {
  playwrightSpec: { command: process.execPath, args: [mockServerPath, 'pw'], env: process.env },
  devtoolsSpec: { command: process.execPath, args: [mockServerPath, 'dt'], env: process.env },
});

try {
  const health0 = await (await fetch(`http://127.0.0.1:${srv.port}/healthz`)).json();
  assert.equal(health0.ok, true);
  assert.equal(health0.playwrightTools, 1);
  assert.equal(health0.devtoolsTools, 1);
  assert.equal(health0.activePlaywrightBackends, 0);
  assert.equal(health0.activeDevtoolsBackends, 0);

  const client = new Client({ name: 'test-client', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL(srv.url));
  await client.connect(transport);

  // Listing tools must NOT spawn backends
  const listed = await client.listTools();
  assert.deepEqual(listed.tools.map((t) => t.name).sort(), ['browser_echo', 'devtools_list_pages']);
  const healthAfterList = await (await fetch(`http://127.0.0.1:${srv.port}/healthz`)).json();
  assert.equal(healthAfterList.activePlaywrightBackends, 0);
  assert.equal(healthAfterList.activeDevtoolsBackends, 0);

  // Call Playwright tool -> only Playwright spawns
  const pwRes = await client.callTool({ name: 'browser_echo', arguments: { msg: 'hi' } });
  const pwPayload = JSON.parse(pwRes.content[0].text);
  assert.deepEqual(pwPayload, { backend: 'pw', name: 'browser_echo', args: { msg: 'hi' } });
  const healthAfterPw = await (await fetch(`http://127.0.0.1:${srv.port}/healthz`)).json();
  assert.equal(healthAfterPw.activePlaywrightBackends, 1);
  assert.equal(healthAfterPw.activeDevtoolsBackends, 0);

  // Call DevTools tool -> prefix stripped, routed to DevTools
  const dtRes = await client.callTool({ name: 'devtools_list_pages', arguments: { tag: 'tab1' } });
  const dtPayload = JSON.parse(dtRes.content[0].text);
  assert.deepEqual(dtPayload, { backend: 'dt', name: 'list_pages', args: { tag: 'tab1' } });
  const healthAfterDt = await (await fetch(`http://127.0.0.1:${srv.port}/healthz`)).json();
  assert.equal(healthAfterDt.activeDevtoolsBackends, 1);

  // Wait for idle teardown of DevTools (>300ms) -> backend cleanly closes while HTTP session stays alive
  await new Promise((r) => setTimeout(r, 450));
  const healthAfterDtIdle = await (await fetch(`http://127.0.0.1:${srv.port}/healthz`)).json();
  assert.equal(healthAfterDtIdle.activeDevtoolsBackends, 0);

  // Calling DevTools again transparently respawns it on the same session
  const dtRes2 = await client.callTool({ name: 'devtools_list_pages', arguments: { tag: 'respawned' } });
  assert.equal(JSON.parse(dtRes2.content[0].text).args.tag, 'respawned');

  // Unknown session returns 404
  const badResp = await fetch(srv.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'mcp-session-id': 'nonexistent' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'tools/list' }),
  });
  assert.equal(badResp.status, 404);

  await client.close();
} finally {
  await srv.close();
}

// 2. Graceful degradation: DevTools fails to start, Playwright keeps working
const degSrv = await startUnifiedServer(cfg, {
  playwrightSpec: { command: process.execPath, args: [mockServerPath, 'pw'], env: process.env },
  devtoolsSpec: { command: process.execPath, args: [mockServerPath, 'fail'], env: process.env },
});
try {
  const health = await (await fetch(`http://127.0.0.1:${degSrv.port}/healthz`)).json();
  assert.equal(health.playwrightTools, 1);
  assert.equal(health.devtoolsTools, 0);
  assert.equal(health.devtoolsAvailable, false);

  const client = new Client({ name: 'deg-client', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(degSrv.url)));
  const listed = await client.listTools();
  assert.deepEqual(listed.tools.map((t) => t.name), ['browser_echo']);
  const res = await client.callTool({ name: 'browser_echo', arguments: { msg: 'still-alive' } });
  assert.equal(JSON.parse(res.content[0].text).args.msg, 'still-alive');
  await client.close();
} finally {
  await degSrv.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log('E2E_UNIFIED_MCP_OK');
"""
        res = subprocess.run(['node', '--input-type=module', '-e', script], cwd=str(ROOT), capture_output=True, text=True, timeout=30)
        self.assertEqual(res.returncode, 0, msg=f'stdout={res.stdout}\nstderr={res.stderr}')
        self.assertIn('E2E_UNIFIED_MCP_OK', res.stdout)

    def test_service_unit_runs_unified_mcp_with_privacy_and_idle_guards(self):
        unit = (ROOT / 'deploy' / 'cloud-browser' / 'playwright-mcp-cdp.service').read_text(encoding='utf-8')
        self.assertIn('/opt/playwright-mcp/unified-mcp.mjs', unit)
        self.assertIn('CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS=1', unit)
        self.assertIn('CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1', unit)
        self.assertIn('DEVTOOLS_IDLE_TIMEOUT=5m', unit)

    def test_background_devtools_recovery_notifies_clients_and_reaps_idle_sse(self):
        if not (ROOT / 'node_modules' / '@modelcontextprotocol' / 'sdk').exists():
            self.skipTest('@modelcontextprotocol/sdk not installed in this checkout')

        script = r"""
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { ToolListChangedNotificationSchema } from '@modelcontextprotocol/sdk/types.js';
import { parseCliArgs, startUnifiedServer } from './unified-mcp.mjs';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unified-mcp-recover-'));
const flagFile = path.join(tmpDir, 'dt-ready');
const mockServerPath = path.join(tmpDir, 'mock-stdio-mcp.mjs');
fs.writeFileSync(mockServerPath, `
import fs from 'node:fs';
import { Server } from '${path.join(process.cwd(), 'node_modules/@modelcontextprotocol/sdk/dist/esm/server/index.js')}';
import { StdioServerTransport } from '${path.join(process.cwd(), 'node_modules/@modelcontextprotocol/sdk/dist/esm/server/stdio.js')}';
import { ListToolsRequestSchema, CallToolRequestSchema } from '${path.join(process.cwd(), 'node_modules/@modelcontextprotocol/sdk/dist/esm/types.js')}';

const mode = process.argv[2];
const flagPath = process.argv[3];
if (mode === 'dt' && !fs.existsSync(flagPath)) process.exit(2);

const tools = mode === 'pw'
  ? [{ name: 'browser_echo', description: 'PW echo', inputSchema: { type: 'object' } }]
  : [{ name: 'list_pages', description: 'DT pages', inputSchema: { type: 'object' } }];

const server = new Server({ name: 'mock-' + mode, version: '1.0.0' }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));
server.setRequestHandler(CallToolRequestSchema, async () => ({ content: [{ type: 'text', text: mode }] }));
await server.connect(new StdioServerTransport());
`);

const cfg = parseCliArgs([
  '--host', '127.0.0.1',
  '--port', '0',
  '--allowed-hosts', '*',
  '--session-idle-timeout', '400ms',
], {
  DEVTOOLS_RETRY_MS: '120',
});

const srv = await startUnifiedServer(cfg, {
  playwrightSpec: { command: process.execPath, args: [mockServerPath, 'pw', flagFile], env: process.env },
  devtoolsSpec: { command: process.execPath, args: [mockServerPath, 'dt', flagFile], env: process.env },
  reaperIntervalMs: 80,
});

try {
  // Connect long-lived SSE client while DevTools is initially unavailable
  const client = new Client({ name: 'sse-watcher', version: '1.0.0' });
  let listChangedFired = false;
  const listChangedPromise = new Promise((resolve) => {
    client.setNotificationHandler(ToolListChangedNotificationSchema, () => {
      listChangedFired = true;
      resolve();
    });
  });
  await client.connect(new SSEClientTransport(new URL(`http://127.0.0.1:${srv.port}/sse`)));
  const before = await client.listTools();
  assert.deepEqual(before.tools.map((t) => t.name), ['browser_echo']);

  // Enable DevTools without calling listTools() -> background reaper must recover & broadcast list_changed
  fs.writeFileSync(flagFile, 'ok');
  await Promise.race([
    listChangedPromise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Timed out waiting for tools/list_changed')), 5000)),
  ]);
  assert.equal(listChangedFired, true);

  const after = await client.listTools();
  assert.deepEqual(after.tools.map((t) => t.name).sort(), ['browser_echo', 'devtools_list_pages']);
  await client.close();

  // Open a raw half-open GET /sse connection and verify reaperTimer evicts it after sessionIdleTimeout
  const rawReq = http.get(`http://127.0.0.1:${srv.port}/sse`);
  await new Promise((resolve, reject) => {
    rawReq.once('response', (res) => {
      res.once('data', () => resolve());
    });
    rawReq.once('error', reject);
  });
  const hActive = await (await fetch(`http://127.0.0.1:${srv.port}/healthz`)).json();
  assert.equal(hActive.activeSessions, 1);

  await new Promise((r) => setTimeout(r, 650));
  const hReaped = await (await fetch(`http://127.0.0.1:${srv.port}/healthz`)).json();
  assert.equal(hReaped.activeSessions, 0);
  rawReq.destroy();
} finally {
  await srv.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
console.log('RECOVERY_AND_SSE_REAP_OK');
"""
        res = subprocess.run(['node', '--input-type=module', '-e', script], cwd=str(ROOT), capture_output=True, text=True, timeout=30)
        self.assertEqual(res.returncode, 0, msg=f'stdout={res.stdout}\nstderr={res.stderr}')
        self.assertIn('RECOVERY_AND_SSE_REAP_OK', res.stdout)
