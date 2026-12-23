#!/usr/bin/env node
/**
 * Unified Cloud Browser MCP Server:
 * Dynamically composes official `@playwright/mcp` (`browser_*`) and
 * `chrome-devtools-mcp` (`devtools_*`) into a single Streamable HTTP (+ legacy SSE)
 * MCP endpoint over the shared persistent Chrome Auto-Wake CDP proxy.
 *
 * Key properties:
 * - Zero hardcoded tool names/schemas: dynamically discovers tools from both upstream
 *   binaries over standard MCP stdio, so upstream npm upgrades sync automatically.
 * - Zero-wake catalog discovery: startup/listTools probing never touches Chrome CDP.
 * - Lazy per-session backends + idle teardown: DevTools spawns only on `devtools_*`
 *   calls and disconnects/exits cleanly when idle, preserving 0 MB container auto-sleep.
 * - Graceful degradation: if DevTools fails to probe or crashes, Playwright continues
 *   serving `browser_*` without interruption and DevTools transparently self-heals.
 */

import fs from 'node:fs';
import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_DEVTOOLS_PREFIX = 'devtools_';
export const DEFAULT_DEVTOOLS_IDLE_TIMEOUT = '5m';
export const DEFAULT_PLAYWRIGHT_IDLE_TIMEOUT = '20m';
export const DEFAULT_SESSION_IDLE_TIMEOUT = '4h';
export const DEFAULT_TOOL_TIMEOUT_MS = 300_000;
export const DEFAULT_PROBE_TIMEOUT_MS = 30_000;
export const DEFAULT_DEVTOOLS_RETRY_MS = 60_000;
export const DEFAULT_MAX_SESSIONS = 64;

const SERVER_INSTRUCTIONS = [
  'Unified persistent Cloud Browser MCP combining Playwright (`browser_*`) and Google Chrome DevTools (`devtools_*`) on the same shared Chrome instance.',
  'Use `browser_*` tools for routine navigation, form filling, accessibility snapshots, PDF export, and human-in-the-loop workflows.',
  'Use `devtools_*` tools for deep inspection (performance traces, Lighthouse audits, CSS rules, heap snapshots, network mocking, logpoints, screencast). When switching from `browser_*` to `devtools_*`, call `devtools_list_pages` first to get the target `pageId`.',
].join(' ');

export function parseDurationMs(value, fallbackMs) {
  if (value === undefined || value === null || value === '') return fallbackMs;
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  const raw = String(value).trim().toLowerCase();
  if (/^\d+$/.test(raw)) return Number.parseInt(raw, 10);
  const match = raw.match(/^(\d+)\s*(ms|s|m|h)$/);
  if (!match) {
    throw new Error(`Invalid duration "${value}". Expected formats like 500ms, 90s, 5m, 2h.`);
  }
  const amount = Number.parseInt(match[1], 10);
  const unit = match[2];
  const factor = unit === 'ms' ? 1 : unit === 's' ? 1000 : unit === 'm' ? 60_000 : 3_600_000;
  return amount * factor;
}

export function parseExtraArgs(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  const trimmed = String(raw).trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) throw new Error('DEVTOOLS_EXTRA_ARGS JSON must be an array');
    return parsed.map(String).filter(Boolean);
  }
  const tokens = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (quote) {
      if (ch === quote) quote = null;
      else if (ch === '\\' && quote === '"' && i + 1 < trimmed.length) {
        i += 1;
        cur += trimmed[i];
      } else cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur) {
        tokens.push(cur);
        cur = '';
      }
    } else {
      cur += ch;
    }
  }
  if (quote) throw new Error('Unterminated quote in DEVTOOLS_EXTRA_ARGS');
  if (cur) tokens.push(cur);
  return tokens;
}

function readOptionValue(argv, index, inlineValue, flagName) {
  if (inlineValue !== undefined) return { value: inlineValue, nextIndex: index };
  if (index + 1 >= argv.length) {
    throw new Error(`Missing value for ${flagName}`);
  }
  return { value: argv[index + 1], nextIndex: index + 1 };
}

export function parseCliArgs(argv = process.argv.slice(2), env = process.env) {
  const config = {
    host: env.UNIFIED_MCP_HOST || '127.0.0.1',
    port: Number.parseInt(env.UNIFIED_MCP_PORT || '18920', 10),
    allowedHosts: env.UNIFIED_MCP_ALLOWED_HOSTS
      ? env.UNIFIED_MCP_ALLOWED_HOSTS.split(',').map((h) => h.trim()).filter(Boolean)
      : null,
    cdpEndpoint: env.CDP_ENDPOINT || '',
    outputDir: env.PLAYWRIGHT_OUTPUT_DIR || '',
    playwrightForwardArgs: [],
    devtoolsEnabled: env.DEVTOOLS_ENABLED !== '0' && env.DEVTOOLS_ENABLED !== 'false',
    devtoolsPrefix: env.DEVTOOLS_PREFIX || DEFAULT_DEVTOOLS_PREFIX,
    devtoolsIdleTimeout: env.DEVTOOLS_IDLE_TIMEOUT || DEFAULT_DEVTOOLS_IDLE_TIMEOUT,
    devtoolsScreenshotFormat: env.DEVTOOLS_SCREENSHOT_FORMAT || 'webp',
    devtoolsScreenshotMaxWidth: env.DEVTOOLS_SCREENSHOT_MAX_WIDTH || '1280',
    devtoolsExtraArgs: parseExtraArgs(env.DEVTOOLS_EXTRA_ARGS || ''),
    playwrightIdleMs: parseDurationMs(env.PLAYWRIGHT_IDLE_TIMEOUT, parseDurationMs(DEFAULT_PLAYWRIGHT_IDLE_TIMEOUT)),
    sessionIdleMs: parseDurationMs(env.UNIFIED_SESSION_IDLE_TIMEOUT, parseDurationMs(DEFAULT_SESSION_IDLE_TIMEOUT)),
    toolTimeoutMs: Number.parseInt(env.UNIFIED_TOOL_TIMEOUT_MS || String(DEFAULT_TOOL_TIMEOUT_MS), 10),
    probeTimeoutMs: Number.parseInt(env.UNIFIED_PROBE_TIMEOUT_MS || String(DEFAULT_PROBE_TIMEOUT_MS), 10),
    devtoolsRetryMs: Number.parseInt(env.DEVTOOLS_RETRY_MS || String(DEFAULT_DEVTOOLS_RETRY_MS), 10),
    maxSessions: Number.parseInt(env.UNIFIED_MAX_SESSIONS || String(DEFAULT_MAX_SESSIONS), 10),
    playwrightBin: env.PLAYWRIGHT_MCP_BIN || path.join(__dirname, 'node_modules', '@playwright', 'mcp', 'cli.js'),
    devtoolsBin: env.CHROME_DEVTOOLS_MCP_BIN || path.join(__dirname, 'node_modules', '.bin', 'chrome-devtools-mcp'),
    nodeBin: env.NODE_BIN || process.execPath,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    const eqIdx = token.startsWith('--') ? token.indexOf('=') : -1;
    const flag = eqIdx > 0 ? token.slice(0, eqIdx) : token;
    const inlineValue = eqIdx > 0 ? token.slice(eqIdx + 1) : undefined;

    switch (flag) {
      case '--host': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.host = res.value;
        i = res.nextIndex;
        break;
      }
      case '--port': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.port = Number.parseInt(res.value, 10);
        i = res.nextIndex;
        break;
      }
      case '--allowed-hosts': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        const hosts = res.value.split(',').map((h) => h.trim()).filter(Boolean);
        config.allowedHosts = [...(config.allowedHosts || []), ...hosts];
        i = res.nextIndex;
        break;
      }
      case '--cdp-endpoint': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.cdpEndpoint = res.value;
        config.playwrightForwardArgs.push('--cdp-endpoint', res.value);
        i = res.nextIndex;
        break;
      }
      case '--output-dir': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.outputDir = res.value;
        config.playwrightForwardArgs.push('--output-dir', res.value);
        i = res.nextIndex;
        break;
      }
      case '--no-devtools':
        config.devtoolsEnabled = false;
        break;
      case '--devtools-prefix': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.devtoolsPrefix = res.value;
        i = res.nextIndex;
        break;
      }
      case '--devtools-idle-timeout': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.devtoolsIdleTimeout = res.value;
        i = res.nextIndex;
        break;
      }
      case '--devtools-screenshot-format': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.devtoolsScreenshotFormat = res.value;
        i = res.nextIndex;
        break;
      }
      case '--devtools-screenshot-max-width': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.devtoolsScreenshotMaxWidth = res.value;
        i = res.nextIndex;
        break;
      }
      case '--devtools-extra-arg': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.devtoolsExtraArgs.push(res.value);
        i = res.nextIndex;
        break;
      }
      case '--playwright-idle-timeout': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.playwrightIdleMs = parseDurationMs(res.value);
        i = res.nextIndex;
        break;
      }
      case '--session-idle-timeout': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.sessionIdleMs = parseDurationMs(res.value);
        i = res.nextIndex;
        break;
      }
      case '--tool-timeout-ms': {
        const res = readOptionValue(argv, i, inlineValue, flag);
        config.toolTimeoutMs = Number.parseInt(res.value, 10);
        i = res.nextIndex;
        break;
      }
      default:
        // Forward all Playwright-native flags transparently so upstream upgrades work seamlessly.
        config.playwrightForwardArgs.push(token);
        break;
    }
  }

  config.devtoolsIdleMs = parseDurationMs(config.devtoolsIdleTimeout, 5 * 60_000);
  if (!Number.isInteger(config.port) || config.port < 0 || config.port > 65535) {
    throw new Error(`Invalid port: ${config.port}`);
  }
  return config;
}

export function buildPlaywrightArgs(config) {
  return [config.playwrightBin, ...config.playwrightForwardArgs];
}

export function buildDevtoolsArgs(config) {
  const args = [config.devtoolsBin];
  if (config.cdpEndpoint) {
    args.push(`--browserUrl=${config.cdpEndpoint}`);
  }
  if (config.devtoolsIdleTimeout) {
    args.push(`--idleTimeout=${config.devtoolsIdleTimeout}`);
  }
  args.push(
    '--no-usage-statistics',
    '--no-performance-crux',
    '--backgroundNewPages',
    '--no-category-input',
    '--categoryNetworkMocks',
  );
  if (config.devtoolsScreenshotFormat) {
    args.push(`--screenshotFormat=${config.devtoolsScreenshotFormat}`);
  }
  if (config.devtoolsScreenshotMaxWidth) {
    args.push(`--screenshotMaxWidth=${config.devtoolsScreenshotMaxWidth}`);
  }
  if (config.outputDir) {
    args.push(`--filesystemRoot=${config.outputDir}`);
  }
  if (config.devtoolsExtraArgs?.length) {
    args.push(...config.devtoolsExtraArgs);
  }
  return args;
}

export function buildDevtoolsEnv(baseEnv = process.env) {
  return {
    ...baseEnv,
    CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1',
    CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS: '1',
  };
}

export function prefixDevtoolsTools(tools, prefix = DEFAULT_DEVTOOLS_PREFIX) {
  return (tools || []).map((tool) => {
    const baseDesc = typeof tool.description === 'string' ? tool.description.trim() : '';
    const description = baseDesc.startsWith('[Chrome DevTools]')
      ? baseDesc
      : `[Chrome DevTools] ${baseDesc}`.trim();
    return {
      ...tool,
      name: `${prefix}${tool.name}`,
      description,
    };
  });
}

export function mergeToolCatalog(playwrightTools, devtoolsTools) {
  const seen = new Set();
  const merged = [];
  for (const tool of playwrightTools || []) {
    if (!tool?.name || seen.has(tool.name)) continue;
    seen.add(tool.name);
    merged.push(tool);
  }
  for (const tool of devtoolsTools || []) {
    if (!tool?.name || seen.has(tool.name)) continue;
    seen.add(tool.name);
    merged.push(tool);
  }
  return merged;
}

function logInfo(msg) {
  console.error(`[unified-mcp] ${msg}`);
}

function logWarn(msg) {
  console.error(`[unified-mcp] WARN: ${msg}`);
}

function createSpawnSpec(command, args, env) {
  return { command, args, env };
}

async function probeStdioBackend(name, spec, timeoutMs) {
  const transport = new StdioClientTransport({
    command: spec.command,
    args: spec.args,
    env: spec.env,
    stderr: 'pipe',
  });
  let stderrTail = '';
  transport.stderr?.on('data', (chunk) => {
    stderrTail = (stderrTail + chunk.toString('utf8')).slice(-2000);
  });
  const client = new Client({ name: `unified-mcp-probe-${name}`, version: '1.0.0' });
  let timer = null;
  try {
    const res = await Promise.race([
      (async () => {
        await client.connect(transport);
        return await client.listTools(undefined, { timeout: timeoutMs });
      })(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${name} probe timed out after ${timeoutMs}ms`)), timeoutMs);
        timer.unref?.();
      }),
    ]);
    return Array.isArray(res?.tools) ? res.tools : [];
  } catch (err) {
    const suffix = stderrTail.trim() ? ` | stderr: ${stderrTail.trim().slice(-400)}` : '';
    throw new Error(`${name} probe failed: ${err?.message || err}${suffix}`);
  } finally {
    if (timer) clearTimeout(timer);
    await client.close().catch(() => {});
    await transport.close().catch(() => {});
  }
}

export class ManagedStdioBackend {
  #name;
  #spec;
  #idleMs;
  #toolTimeoutMs;
  #client = null;
  #transport = null;
  #connectPromise = null;
  #idleTimer = null;
  #inFlight = 0;
  #closed = false;

  constructor({ name, spec, idleMs, toolTimeoutMs }) {
    this.#name = name;
    this.#spec = spec;
    this.#idleMs = idleMs;
    this.#toolTimeoutMs = toolTimeoutMs;
  }

  get isConnected() {
    return Boolean(this.#client);
  }

  #clearIdleTimer() {
    if (this.#idleTimer) {
      clearTimeout(this.#idleTimer);
      this.#idleTimer = null;
    }
  }

  #armIdleTimer() {
    this.#clearIdleTimer();
    if (!this.#idleMs || this.#idleMs <= 0 || this.#closed || !this.#client) return;
    this.#idleTimer = setTimeout(() => {
      if (this.#inFlight > 0) {
        this.#armIdleTimer();
        return;
      }
      logInfo(`Closing idle ${this.#name} backend after ${this.#idleMs}ms`);
      void this.disconnect();
    }, this.#idleMs);
    this.#idleTimer.unref?.();
  }

  async #ensureConnected() {
    if (this.#closed) {
      throw new Error(`${this.#name} backend is closed`);
    }
    if (this.#client) {
      return this.#client;
    }
    if (this.#connectPromise) {
      return await this.#connectPromise;
    }
    const connectPromise = (async () => {
      const transport = new StdioClientTransport({
        command: this.#spec.command,
        args: this.#spec.args,
        env: this.#spec.env,
        stderr: 'pipe',
      });
      transport.stderr?.on('data', (chunk) => {
        const text = chunk.toString('utf8').trim();
        if (text) {
          for (const line of text.split(/\r?\n/)) {
            if (line.trim()) console.error(`[unified-mcp:${this.#name}] ${line}`);
          }
        }
      });
      const client = new Client({ name: `unified-mcp-${this.#name}`, version: '1.0.0' });
      const evict = () => {
        if (this.#client === client) {
          this.#client = null;
          this.#transport = null;
          this.#clearIdleTimer();
        }
      };
      transport.onclose = evict;
      transport.onerror = (err) => {
        logWarn(`${this.#name} transport error: ${err?.message || err}`);
      };
      try {
        await client.connect(transport);
        if (this.#closed) {
          await client.close().catch(() => {});
          await transport.close().catch(() => {});
          throw new Error(`${this.#name} backend closed while connecting`);
        }
        this.#client = client;
        this.#transport = transport;
        this.#armIdleTimer();
        return client;
      } catch (err) {
        await client.close().catch(() => {});
        await transport.close().catch(() => {});
        throw err;
      }
    })();

    this.#connectPromise = connectPromise;
    try {
      return await connectPromise;
    } finally {
      if (this.#connectPromise === connectPromise) {
        this.#connectPromise = null;
      }
    }
  }

  async callTool(name, args) {
    this.#inFlight += 1;
    this.#clearIdleTimer();
    try {
      const client = await this.#ensureConnected();
      return await client.callTool(
        { name, arguments: args ?? {} },
        undefined,
        { timeout: this.#toolTimeoutMs, resetTimeoutOnProgress: true },
      );
    } catch (err) {
      const msg = String(err?.message || err || '');
      if (/closed|EPIPE|not connected|EOF/i.test(msg)) {
        await this.disconnect();
      }
      throw err;
    } finally {
      this.#inFlight = Math.max(0, this.#inFlight - 1);
      if (this.#inFlight === 0 && this.#client && !this.#closed) {
        this.#armIdleTimer();
      }
    }
  }

  async disconnect() {
    this.#clearIdleTimer();
    const client = this.#client;
    const transport = this.#transport;
    this.#client = null;
    this.#transport = null;
    await Promise.allSettled([
      client?.close(),
      transport?.close(),
    ]);
  }

  async close() {
    this.#closed = true;
    await this.disconnect();
  }
}

export class UnifiedMcpHub {
  #config;
  #playwrightSpec;
  #devtoolsSpec;
  #playwrightTools = [];
  #devtoolsTools = [];
  #devtoolsAvailable = false;
  #lastDevtoolsProbeAt = 0;
  #probeInFlight = null;
  #retryInFlight = null;
  #activeServers = new Set();

  constructor(config, overrides = {}) {
    this.#config = config;
    this.#playwrightSpec = overrides.playwrightSpec
      || createSpawnSpec(config.nodeBin, buildPlaywrightArgs(config), process.env);
    this.#devtoolsSpec = overrides.devtoolsSpec
      || createSpawnSpec(config.nodeBin, buildDevtoolsArgs(config), buildDevtoolsEnv(process.env));
  }

  get status() {
    return {
      playwrightTools: this.#playwrightTools.length,
      devtoolsTools: this.#devtoolsTools.length,
      devtoolsEnabled: this.#config.devtoolsEnabled,
      devtoolsAvailable: this.#devtoolsAvailable,
      devtoolsPrefix: this.#config.devtoolsPrefix,
      cdpEndpoint: this.#config.cdpEndpoint || null,
    };
  }

  async probeInitialCatalog() {
    if (this.#probeInFlight) return this.#probeInFlight;
    this.#probeInFlight = (async () => {
      const pwPromise = probeStdioBackend('playwright', this.#playwrightSpec, this.#config.probeTimeoutMs);
      const dtPromise = this.#config.devtoolsEnabled
        ? probeStdioBackend('devtools', this.#devtoolsSpec, this.#config.probeTimeoutMs)
            .then((tools) => ({ ok: true, tools }))
            .catch((err) => ({ ok: false, err }))
        : Promise.resolve({ ok: false, disabled: true });

      const [pwTools, dtRes] = await Promise.all([pwPromise, dtPromise]);
      this.#playwrightTools = pwTools;
      if (this.#config.devtoolsEnabled) {
        this.#lastDevtoolsProbeAt = Date.now();
        if (dtRes.ok) {
          this.#devtoolsTools = prefixDevtoolsTools(dtRes.tools, this.#config.devtoolsPrefix);
          this.#devtoolsAvailable = true;
          logInfo(`Catalog ready: ${this.#playwrightTools.length} playwright + ${this.#devtoolsTools.length} devtools tools`);
        } else {
          this.#devtoolsTools = [];
          this.#devtoolsAvailable = false;
          logWarn(`DevTools unavailable at startup (gracefully degraded to Playwright-only): ${dtRes.err?.message || dtRes.err}`);
        }
      } else {
        this.#devtoolsTools = [];
        this.#devtoolsAvailable = false;
        logInfo(`Catalog ready: ${this.#playwrightTools.length} playwright tools (DevTools disabled)`);
      }
      return this.getMergedTools();
    })().finally(() => {
      this.#probeInFlight = null;
    });
    return this.#probeInFlight;
  }

  async retryDevtoolsIfNeeded() {
    if (!this.#config.devtoolsEnabled || this.#devtoolsAvailable) return;
    if (this.#retryInFlight) return this.#retryInFlight;
    if (Date.now() - this.#lastDevtoolsProbeAt < this.#config.devtoolsRetryMs) return;
    this.#lastDevtoolsProbeAt = Date.now();
    this.#retryInFlight = (async () => {
      try {
        const dtTools = await probeStdioBackend('devtools', this.#devtoolsSpec, this.#config.probeTimeoutMs);
        this.#devtoolsTools = prefixDevtoolsTools(dtTools, this.#config.devtoolsPrefix);
        this.#devtoolsAvailable = true;
        logInfo(`DevTools recovered: ${this.#devtoolsTools.length} tools now available`);
        for (const srv of this.#activeServers) {
          void srv.sendToolListChanged().catch(() => {});
        }
      } catch (err) {
        logWarn(`DevTools retry probe failed (continuing Playwright-only): ${err?.message || err}`);
      }
    })().finally(() => {
      this.#retryInFlight = null;
    });
    return this.#retryInFlight;
  }

  async listTools() {
    if (this.#playwrightTools.length === 0) {
      await this.probeInitialCatalog();
    } else {
      await this.retryDevtoolsIfNeeded();
    }
    return this.getMergedTools();
  }

  getMergedTools() {
    return mergeToolCatalog(this.#playwrightTools, this.#devtoolsTools);
  }

  createSession() {
    const playwrightBackend = new ManagedStdioBackend({
      name: 'playwright',
      spec: this.#playwrightSpec,
      idleMs: this.#config.playwrightIdleMs,
      toolTimeoutMs: this.#config.toolTimeoutMs,
    });
    const devtoolsBackend = this.#config.devtoolsEnabled
      ? new ManagedStdioBackend({
          name: 'devtools',
          spec: this.#devtoolsSpec,
          idleMs: this.#config.devtoolsIdleMs,
          toolTimeoutMs: this.#config.toolTimeoutMs,
        })
      : null;

    const server = new Server(
      { name: 'cloud-browser-unified-mcp', version: '1.0.0' },
      {
        capabilities: { tools: { listChanged: true } },
        instructions: SERVER_INSTRUCTIONS,
      },
    );
    this.#activeServers.add(server);

    const prefix = this.#config.devtoolsPrefix;
    let lastActivityAt = Date.now();
    const touch = () => {
      lastActivityAt = Date.now();
    };

    server.setRequestHandler(ListToolsRequestSchema, async () => {
      touch();
      const tools = await this.listTools();
      return { tools };
    });

    server.setRequestHandler(CallToolRequestSchema, async (request) => {
      touch();
      const toolName = String(request.params?.name || '');
      const toolArgs = request.params?.arguments ?? {};
      if (!toolName) {
        throw new McpError(ErrorCode.InvalidParams, 'Tool name is required');
      }

      if (prefix && toolName.startsWith(prefix)) {
        if (!devtoolsBackend) {
          throw new McpError(ErrorCode.MethodNotFound, `DevTools backend is disabled; unknown tool: ${toolName}`);
        }
        const upstreamName = toolName.slice(prefix.length);
        try {
          return await devtoolsBackend.callTool(upstreamName, toolArgs);
        } catch (err) {
          logWarn(`DevTools tool ${toolName} failed: ${err?.message || err}`);
          return {
            isError: true,
            content: [{ type: 'text', text: `[Chrome DevTools error] ${err?.message || String(err)}` }],
          };
        }
      }

      try {
        return await playwrightBackend.callTool(toolName, toolArgs);
      } catch (err) {
        logWarn(`Playwright tool ${toolName} failed: ${err?.message || err}`);
        return {
          isError: true,
          content: [{ type: 'text', text: `[Playwright MCP error] ${err?.message || String(err)}` }],
        };
      }
    });

    let closed = false;
    const close = async () => {
      if (closed) return;
      closed = true;
      this.#activeServers.delete(server);
      await Promise.allSettled([
        devtoolsBackend?.close(),
        playwrightBackend.close(),
        server.close(),
      ]);
    };

    return {
      server,
      touch,
      get lastActivityAt() {
        return lastActivityAt;
      },
      get playwrightConnected() {
        return playwrightBackend.isConnected;
      },
      get devtoolsConnected() {
        return Boolean(devtoolsBackend?.isConnected);
      },
      close,
    };
  }
}

function sendJson(res, statusCode, payload) {
  if (res.headersSent) return;
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

export async function startUnifiedServer(config, overrides = {}) {
  const hub = new UnifiedMcpHub(config, overrides);
  await hub.probeInitialCatalog();

  const streamableSessions = new Map();
  const sseSessions = new Map();

  const evictOldestIfNeeded = async () => {
    const total = streamableSessions.size + sseSessions.size;
    if (total < config.maxSessions) return;
    let oldestKey = null;
    let oldestMap = null;
    let oldestTs = Infinity;
    for (const [id, entry] of streamableSessions.entries()) {
      if (entry.session.lastActivityAt < oldestTs) {
        oldestTs = entry.session.lastActivityAt;
        oldestKey = id;
        oldestMap = streamableSessions;
      }
    }
    for (const [id, entry] of sseSessions.entries()) {
      if (entry.session.lastActivityAt < oldestTs) {
        oldestTs = entry.session.lastActivityAt;
        oldestKey = id;
        oldestMap = sseSessions;
      }
    }
    if (oldestKey && oldestMap) {
      const entry = oldestMap.get(oldestKey);
      oldestMap.delete(oldestKey);
      logInfo(`Evicting oldest idle session ${oldestKey} (cap=${config.maxSessions})`);
      await Promise.allSettled([entry?.transport?.close(), entry?.session?.close()]);
    }
  };


function loadOptionalOAuthConfig() {
  const cfgPath = process.env.PLAYWRIGHT_OAUTH_CONFIG || '/etc/playwright-mcp/oauth.json';
  try {
    if (!fs.existsSync(cfgPath)) return null;
    return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  } catch (err) {
    logWarn(`Failed to load OAuth config ${cfgPath}: ${err?.message || err}`);
    return null;
  }
}

async function verifyOAuthBearer(token, cfg) {
  if (!token || typeof token !== 'string' || token.length > 16384) return false;
  const scope = cfg.required_scope || 'playwright';
  try {
    const basic = Buffer.from(`${cfg.introspection_client_id}:${cfg.introspection_client_secret}`).toString('base64');
    const resp = await fetch(cfg.introspection_endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({ token }).toString(),
      signal: AbortSignal.timeout(10000),
    });
    if (!resp.ok) return false;
    const payload = await resp.json();
    if (!payload || payload.active !== true) return false;
    if (payload.iss !== cfg.issuer) return false;
    if (!Array.isArray(cfg.allowed_subjects) || !cfg.allowed_subjects.includes(payload.sub)) return false;
    const binding = payload.resource ?? payload.aud;
    const audiences = typeof binding === 'string' ? [binding] : binding;
    if (!Array.isArray(audiences) || !audiences.includes(cfg.public_url)) return false;
    const rawScopes = payload.scope ?? payload.scopes;
    const scopes = typeof rawScopes === 'string' ? rawScopes.split(/\s+/) : rawScopes;
    if (!Array.isArray(scopes) || !scopes.includes(scope)) return false;
    const exp = payload.exp;
    if (typeof exp !== 'number' || !Number.isFinite(exp) || exp <= Date.now() / 1000) return false;
    return true;
  } catch {
    return false;
  }
}

  const oauthConfig = loadOptionalOAuthConfig();
  let allowedHosts = null;
  let allowAnyHost = false;

  const httpServer = http.createServer(async (req, res) => {
    try {
      if (!allowAnyHost) {
        const reqHost = req.headers.host?.toLowerCase();
        if (!reqHost) {
          res.statusCode = 400;
          res.end('Missing host');
          return;
        }
        if (allowedHosts && !allowedHosts.includes(reqHost)) {
          res.statusCode = 403;
          res.end(`Access is only allowed at ${allowedHosts.join(', ')}`);
          return;
        }
      }

      const url = new URL(req.url || '/', 'http://localhost');

      if (oauthConfig && url.pathname === '/.well-known/oauth-protected-resource/playwright/mcp' && req.method === 'GET') {
        sendJson(res, 200, {
          resource: oauthConfig.public_url,
          authorization_servers: [oauthConfig.issuer],
          scopes_supported: [oauthConfig.required_scope || 'playwright'],
          bearer_methods_supported: ['header'],
        });
        return;
      }

      if (url.pathname === '/playwright/mcp') {
        if (!oauthConfig) {
          sendJson(res, 503, { error: 'oauth_not_configured' });
          return;
        }
        const origin = req.headers.origin;
        const expectedOrigin = new URL(oauthConfig.public_url).origin;
        const allowedOrigins = Array.isArray(oauthConfig.allowed_origins) ? oauthConfig.allowed_origins : [expectedOrigin];
        if (origin && !allowedOrigins.includes(origin)) {
          sendJson(res, 403, { error: 'invalid_origin' });
          return;
        }
        const authHdr = String(req.headers.authorization || '');
        const token = authHdr.toLowerCase().startsWith('bearer ') ? authHdr.slice(7).trim() : '';
        if (!(await verifyOAuthBearer(token, oauthConfig))) {
          res.statusCode = 401;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader(
            'WWW-Authenticate',
            `Bearer error="invalid_token", error_description="Authentication required", resource_metadata="${oauthConfig.metadata_url}"`,
          );
          res.end(JSON.stringify({ error: 'invalid_token', error_description: 'Authentication required' }));
          return;
        }
        url.pathname = '/mcp';
      }

      if (url.pathname === '/healthz' && req.method === 'GET') {
        let activePlaywrightBackends = 0;
        let activeDevtoolsBackends = 0;
        for (const entry of [...streamableSessions.values(), ...sseSessions.values()]) {
          if (entry.session.playwrightConnected) activePlaywrightBackends += 1;
          if (entry.session.devtoolsConnected) activeDevtoolsBackends += 1;
        }
        sendJson(res, 200, {
          ok: true,
          ...hub.status,
          activeSessions: streamableSessions.size + sseSessions.size,
          activePlaywrightBackends,
          activeDevtoolsBackends,
        });
        return;
      }

      // Legacy SSE endpoint (`/sse`)
      if (url.pathname.startsWith('/sse')) {
        if (req.method === 'POST') {
          const sessionId = url.searchParams.get('sessionId');
          if (!sessionId) {
            res.statusCode = 400;
            res.end('Missing sessionId');
            return;
          }
          const entry = sseSessions.get(sessionId);
          if (!entry) {
            res.statusCode = 404;
            res.end('Session not found');
            return;
          }
          entry.session.touch();
          await entry.transport.handlePostMessage(req, res);
          return;
        }
        if (req.method === 'GET') {
          await evictOldestIfNeeded();
          const session = hub.createSession();
          const transport = new SSEServerTransport('/sse', res);
          sseSessions.set(transport.sessionId, { session, transport });
          const cleanup = () => {
            if (sseSessions.delete(transport.sessionId)) {
              void session.close();
            }
          };
          res.on('close', cleanup);
          await session.server.connect(transport);
          const origSseClose = transport.onclose;
          transport.onclose = () => {
            origSseClose?.();
            cleanup();
          };
          return;
        }
        res.statusCode = 405;
        res.end('Method not allowed');
        return;
      }

      // Streamable HTTP endpoint (`/mcp` or default path)
      const sessionIdHeader = req.headers['mcp-session-id'];
      const sessionId = Array.isArray(sessionIdHeader) ? sessionIdHeader[0] : sessionIdHeader;
      if (sessionId) {
        const entry = streamableSessions.get(sessionId);
        if (!entry) {
          sendJson(res, 404, {
            jsonrpc: '2.0',
            error: { code: -32001, message: 'Session not found' },
            id: null,
          });
          return;
        }
        entry.session.touch();
        await entry.transport.handleRequest(req, res);
        return;
      }

      if (req.method === 'POST') {
        await evictOldestIfNeeded();
        const session = hub.createSession();
        let registeredId = null;
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => crypto.randomUUID(),
          onsessioninitialized: (newId) => {
            registeredId = newId;
            streamableSessions.set(newId, { session, transport });
          },
          onsessionclosed: (closedId) => {
            if (streamableSessions.delete(closedId)) {
              void session.close();
            }
          },
        });
        await session.server.connect(transport);
        const origOnClose = transport.onclose;
        transport.onclose = () => {
          origOnClose?.();
          const id = registeredId || transport.sessionId;
          if (id && streamableSessions.delete(id)) {
            void session.close();
          }
        };
        try {
          await transport.handleRequest(req, res);
        } finally {
          if (!registeredId && !transport.sessionId) {
            await session.close();
          }
        }
        return;
      }

      sendJson(res, 400, {
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Bad Request: Missing mcp-session-id' },
        id: null,
      });
    } catch (err) {
      logWarn(`HTTP handler error: ${err?.message || err}`);
      if (!res.headersSent) {
        sendJson(res, 500, {
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal server error' },
          id: null,
        });
      }
    }
  });

  // Periodically retry degraded DevTools and reap stale idle HTTP and SSE sessions
  const reaperIntervalMs = overrides.reaperIntervalMs ?? 60_000;
  const reaperTimer = setInterval(() => {
    void hub.retryDevtoolsIfNeeded();
    if (!config.sessionIdleMs || config.sessionIdleMs <= 0) return;
    const now = Date.now();
    for (const [label, sessions] of [
      ['HTTP', streamableSessions],
      ['SSE', sseSessions],
    ]) {
      for (const [id, entry] of sessions.entries()) {
        if (now - entry.session.lastActivityAt >= config.sessionIdleMs) {
          sessions.delete(id);
          logInfo(`Reaping idle ${label} session ${id}`);
          void Promise.allSettled([entry.transport.close(), entry.session.close()]);
        }
      }
    }
  }, reaperIntervalMs);
  reaperTimer.unref();

  const sockets = new Set();
  httpServer.on('connection', (socket) => {
    sockets.add(socket);
    socket.once('close', () => sockets.delete(socket));
  });

  await new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(config.port, config.host, () => {
      httpServer.off('error', reject);
      resolve();
    });
  });

  const addr = httpServer.address();
  const boundPort = typeof addr === 'object' && addr ? addr.port : config.port;
  const boundHost = typeof addr === 'object' && addr ? addr.address : config.host;
  const defaultHost = `${boundHost === '0.0.0.0' || boundHost === '::' ? 'localhost' : boundHost}:${boundPort}`;
  allowedHosts = (config.allowedHosts?.length ? config.allowedHosts : [defaultHost]).map((h) => h.toLowerCase());
  allowAnyHost = allowedHosts.includes('*');

  logInfo(`Listening on http://${boundHost}:${boundPort}/mcp (allowedHosts=${allowedHosts.join(',')})`);

  let closing = false;
  const close = async () => {
    if (closing) return;
    closing = true;
    clearInterval(reaperTimer);
    const allEntries = [...streamableSessions.values(), ...sseSessions.values()];
    streamableSessions.clear();
    sseSessions.clear();
    await Promise.allSettled(
      allEntries.flatMap((e) => [e.transport.close(), e.session.close()]),
    );
    for (const socket of sockets) {
      socket.destroy();
    }
    sockets.clear();
    await new Promise((resolve) => httpServer.close(() => resolve()));
  };

  return {
    httpServer,
    hub,
    port: boundPort,
    host: boundHost,
    url: `http://${boundHost}:${boundPort}/mcp`,
    close,
  };
}

async function main() {
  const config = parseCliArgs(process.argv.slice(2), process.env);
  const instance = await startUnifiedServer(config);

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logInfo(`Shutting down (${signal})`);
    setTimeout(() => {
      logWarn('Shutdown timeout exceeded, forcing exit');
      process.exit(0);
    }, 5000).unref();
    await instance.close();
    process.exit(0);
  };

  process.on('SIGTERM', () => { void shutdown('SIGTERM'); });
  process.on('SIGINT', () => { void shutdown('SIGINT'); });
  process.on('SIGHUP', () => { void shutdown('SIGHUP'); });
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  main().catch((err) => {
    console.error(`[unified-mcp] FATAL: ${err?.stack || err}`);
    process.exit(1);
  });
}
