#!/usr/bin/env node
// Cloud Browser Gateway:
// - Public HTTPS proxy behind Nginx (127.0.0.1:18925): strong session auth, PWA shell, Selkies HTTP/WSS proxy, mobile CDP input/tabs.
// - Local-only Auto-Wake CDP proxy (127.0.0.1:19222): wakes container on demand for PlayWright MCP / Codex / AGY.
// - Local-only Admin API (127.0.0.1:18926): status + safe cache maintenance for Codex Web & host Auto-Cleaner.

import http from 'node:http';
import { createBrowserMaintenance, lifecycleQueue } from './maintenance.mjs';
import net from 'node:net';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  renderIconSvg,
  renderLoginHtml,
  renderManifest,
  renderSelkiesShellInjection,
  renderShellHtml,
} from './ui.mjs';

const execFileAsync = promisify(execFile);

const CONFIG = {
  publicHost: (process.env.CB_PUBLIC_HOST || 'browser.example.com').trim(),
  publicPort: Number.parseInt(process.env.CB_PUBLIC_PORT || '18925', 10),
  cdpPort: Number.parseInt(process.env.CB_CDP_PORT || '19222', 10),
  adminPort: Number.parseInt(process.env.CB_ADMIN_PORT || '18926', 10),
  selkiesPort: Number.parseInt(process.env.CB_SELKIES_PORT || '19224', 10),
  rawCdpPort: Number.parseInt(process.env.CB_RAW_CDP_PORT || '19223', 10),
  containerName: (process.env.CB_CONTAINER_NAME || 'cloud-browser').trim(),
  ensureScript: (process.env.CB_ENSURE_SCRIPT || '/opt/cloud-browser/ensure-container.sh').trim(),
  configDir: path.resolve(process.env.CB_CONFIG_DIR || '/opt/cloud-browser/config'),
  idleSleepMs: Math.max(60_000, Number.parseInt(process.env.CB_IDLE_SLEEP_MS || String(30 * 60_000), 10)),
  passwordHash: (process.env.CB_PASSWORD_HASH || '').trim(),
  passwordSalt: (process.env.CB_PASSWORD_SALT || '').trim(),
  sessionSecret: (process.env.CB_SESSION_SECRET || '').trim(),
  internalToken: (process.env.CB_INTERNAL_TOKEN || '').trim(),
  restartPlaywrightOnWake: process.env.CB_RESTART_PLAYWRIGHT_ON_WAKE !== '0',
};

if (!CONFIG.passwordHash || !CONFIG.passwordSalt || !CONFIG.sessionSecret || !CONFIG.internalToken) {
  console.error('FATAL: Missing required CB_PASSWORD_HASH / CB_PASSWORD_SALT / CB_SESSION_SECRET / CB_INTERNAL_TOKEN');
  process.exit(1);
}

const COOKIE_NAME = 'cb_sess';
const SESSION_TTL_SEC = 30 * 86_400;
const LOGIN_FAILS = new Map();

let lastActivityAt = Date.now();
let activeViewerSockets = 0;
let activeCdpSockets = 0;
let wakeInFlight = null;
let sleepInFlight = null;
let cachedRunning = false;
const transition = lifecycleQueue();
const maintenance = createBrowserMaintenance({
  configDir: CONFIG.configDir,
  inspect: async () => {
    const { stdout } = await execFileAsync('docker',
      ['inspect', '-f', '{{.State.Status}}', CONFIG.containerName], { timeout: 5000 });
    return stdout.trim();
  },
});

function touchActivity() {
  lastActivityAt = Date.now();
}

function timingSafeEqualStr(a, b) {
  const ab = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

function verifyPassword(plain) {
  if (typeof plain !== 'string' || !plain || plain.length > 256) return false;
  const derived = crypto.scryptSync(plain, CONFIG.passwordSalt, 32).toString('hex');
  return timingSafeEqualStr(derived, CONFIG.passwordHash);
}

function signSessionToken() {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = `${exp}.${nonce}`;
  const sig = crypto.createHmac('sha256', CONFIG.sessionSecret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (typeof token !== 'string' || !token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number.parseInt(expStr, 10);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return false;
  const expected = crypto.createHmac('sha256', CONFIG.sessionSecret).update(`${expStr}.${nonce}`).digest('base64url');
  return timingSafeEqualStr(sig, expected);
}

function parseCookies(req) {
  const out = {};
  const raw = String(req.headers.cookie || '');
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function isAuthed(req) {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[COOKIE_NAME] || '');
}

function clientIp(req) {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xff || req.socket?.remoteAddress || 'unknown';
}

function checkLoginRateLimit(ip) {
  const now = Date.now();
  const rec = LOGIN_FAILS.get(ip);
  if (!rec) return true;
  const fresh = rec.filter((ts) => now - ts < 10 * 60_000);
  if (fresh.length === 0) LOGIN_FAILS.delete(ip);
  else LOGIN_FAILS.set(ip, fresh);
  return fresh.length < 10;
}

function recordLoginFail(ip) {
  const now = Date.now();
  const prev = (LOGIN_FAILS.get(ip) || []).filter((ts) => now - ts < 10 * 60_000);
  prev.push(now);
  LOGIN_FAILS.set(ip, prev);
}

function requireSameOrigin(req, res) {
  const origin = String(req.headers.origin || '').trim();
  const fetchSite = String(req.headers['sec-fetch-site'] || '').trim().toLowerCase();
  if (origin) {
    const allowed = new Set([
      `https://${CONFIG.publicHost}`,
      `http://127.0.0.1:${CONFIG.publicPort}`,
    ]);
    if (!allowed.has(origin)) {
      sendJson(res, 403, { ok: false, error: 'FORBIDDEN_ORIGIN' });
      return false;
    }
  } else if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    sendJson(res, 403, { ok: false, error: 'FORBIDDEN_ORIGIN' });
    return false;
  }
  return true;
}

function sendJson(res, code, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...extraHeaders,
  });
  res.end(body);
}

async function readBody(req, maxBytes = 64 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) throw new Error('PAYLOAD_TOO_LARGE');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function readJsonBody(req) {
  const raw = await readBody(req, 64 * 1024);
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

async function isContainerRunning() {
  try {
    const { stdout } = await execFileAsync('docker', ['inspect', '-f', '{{.State.Running}}', CONFIG.containerName], { timeout: 5000 });
    cachedRunning = stdout.trim() === 'true';
    return cachedRunning;
  } catch {
    cachedRunning = false;
    return false;
  }
}

async function probeLocalHttp(port, pathname) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}${pathname}`, { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
}

async function restartPlaywrightMcpQuiet() {
  if (!CONFIG.restartPlaywrightOnWake) return;
  try {
    await execFileAsync('systemctl', ['restart', 'playwright-mcp.service'], { timeout: 10_000 });
  } catch {
    // Non-fatal if playwright-mcp isn't installed/running.
  }
}

async function wakeContainer() {
  touchActivity();
  if (wakeInFlight) return wakeInFlight;
  wakeInFlight = transition(async () => {
    const wasRunning = await isContainerRunning();
    const alreadyReady = wasRunning
      && await probeLocalHttp(CONFIG.selkiesPort, '/')
      && await probeLocalHttp(CONFIG.rawCdpPort, '/json/version');
    if (alreadyReady) {
      cachedRunning = true;
      return { ok: true, running: true, woke: false };
    }
    await execFileAsync(CONFIG.ensureScript, [], { timeout: 25_000 });
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
      const [selkiesOk, cdpOk] = await Promise.all([
        probeLocalHttp(CONFIG.selkiesPort, '/'),
        probeLocalHttp(CONFIG.rawCdpPort, '/json/version'),
      ]);
      if (selkiesOk && cdpOk) {
        cachedRunning = true;
        touchActivity();
        return { ok: true, running: true, woke: !wasRunning };
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    throw new Error('云端浏览器唤醒超时，请检查容器日志');
  }).finally(() => {
    wakeInFlight = null;
  });
  return wakeInFlight;
}

async function sleepContainer(reason = 'manual') {
  if (sleepInFlight) return sleepInFlight;
  sleepInFlight = transition(async () => {
    if (reason === 'idle-timeout' && (activeViewerSockets || Date.now() - lastActivityAt < CONFIG.idleSleepMs)) {
      return { ok: true, running: await isContainerRunning(), stopped: false };
    }
    const running = await isContainerRunning();
    if (!running) {
      cachedRunning = false;
      return { ok: true, running: false, stopped: false };
    }
    console.log(`[cloud-browser] Sleeping container (${reason})`);
    await execFileAsync('docker', ['stop', '-t', '10', CONFIG.containerName], { timeout: 25_000 });
    cachedRunning = false;
    if (maintenance.pending()) {
      try {
        const result = await maintenance.afterSleep();
        console.log('[cloud-browser] Deferred cache maintenance', JSON.stringify(result));
      } catch (error) {
        console.error('[cloud-browser] Deferred cache maintenance failed', error.code || error.message);
      }
    }
    await restartPlaywrightMcpQuiet();
    return { ok: true, running: false, stopped: true };
  }).finally(() => {
    sleepInFlight = null;
  });
  return sleepInFlight;
}

async function getStatus() {
  const running = await isContainerRunning();
  const idleElapsedMs = Math.max(0, Date.now() - lastActivityAt);
  const idleRemainingSec = running
    ? Math.max(0, Math.round((CONFIG.idleSleepMs - idleElapsedMs) / 1000))
    : 0;
  return {
    ok: true,
    running,
    publicUrl: `https://${CONFIG.publicHost}`,
    activeViewers: activeViewerSockets,
    activeCdp: activeCdpSockets,
    idleSleepSec: Math.round(CONFIG.idleSleepMs / 1000),
    idleRemainingSec,
    cacheMaintenancePending: maintenance.pending(),
    lastActivityAt,
  };
}

export function runMaintenance({ dryRun = false } = {}) {
  return transition(() => maintenance.run({ dryRun }));
}

// --- CDP helpers for mobile Chinese input & tab switcher ---
async function listCdpPageTabs() {
  await wakeContainer();
  const res = await fetch(`http://127.0.0.1:${CONFIG.rawCdpPort}/json/list`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`CDP HTTP ${res.status}`);
  const raw = await res.json();
  return (Array.isArray(raw) ? raw : []).filter((t) => (
    t && t.type === 'page' && typeof t.url === 'string' && !t.url.startsWith('devtools://')
  ));
}

async function sendCdpCommand(wsUrl, method, params = {}) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => {
      try { ws.close(); } catch {}
      reject(new Error('CDP 命令超时'));
    }, 6000);
    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ id: 1, method, params }));
    });
    ws.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse(String(ev.data || '{}'));
        if (msg.id === 1) {
          clearTimeout(timer);
          try { ws.close(); } catch {}
          if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
          else resolve(msg.result || {});
        }
      } catch {}
    });
    ws.addEventListener('error', () => {
      clearTimeout(timer);
      reject(new Error('无法连接 Chrome CDP'));
    });
  });
}

async function getActivePageWsUrl() {
  const tabs = await listCdpPageTabs();
  const target = tabs.find((t) => t.webSocketDebuggerUrl);
  if (!target) throw new Error('当前没有活动标签页');
  return target.webSocketDebuggerUrl;
}

const KEY_MAP = {
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
  Backspace: { key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 },
  Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
  Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
};

// --- Safe file transfer helpers (Downloads + Desktop inside CONFIG.configDir) ---
const ALLOWED_FILE_AREAS = ['Downloads', 'Desktop'];
const MAX_UPLOAD_BYTES = 250 * 1024 * 1024; // 250 MiB (within Nginx 256m cap)

function resolveAreaDir(area) {
  if (!ALLOWED_FILE_AREAS.includes(area)) return null;
  const dir = path.resolve(CONFIG.configDir, area);
  if (!dir.startsWith(`${CONFIG.configDir}${path.sep}`)) return null;
  return dir;
}

function sanitizeUploadFileName(raw) {
  let name = String(raw || '').trim();
  try { name = decodeURIComponent(name); } catch {}
  name = name.replace(/\\/g, '/');
  name = path.posix.basename(name);
  name = name.replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_').replace(/^\.+/, '').trim();
  if (!name || name === '.' || name === '..') name = `upload-${Date.now()}`;
  if (name.length > 180) {
    const ext = path.extname(name).slice(0, 24);
    const stem = name.slice(0, Math.max(1, 180 - ext.length));
    name = `${stem}${ext}`;
  }
  return name;
}

async function resolveSafeExistingFile(area, name) {
  const dir = resolveAreaDir(area);
  if (!dir) return null;
  const clean = String(name || '');
  if (!clean || clean.length > 240 || clean === '.' || clean === '..' || clean.startsWith('.')) return null;
  if (clean.includes('/') || clean.includes('\\') || clean.includes('\0')) return null;
  const full = path.resolve(dir, clean);
  if (path.dirname(full) !== dir) return null;
  try {
    const st = await fsp.lstat(full);
    if (st.isSymbolicLink() || !st.isFile()) return null;
    return { full, stat: st, area, name: clean };
  } catch {
    return null;
  }
}

async function uniqueDestPath(dir, baseName) {
  const ext = path.extname(baseName);
  const stem = ext ? baseName.slice(0, -ext.length) : baseName;
  for (let i = 0; i < 1000; i += 1) {
    const candidate = i === 0 ? baseName : `${stem} (${i})${ext}`;
    const full = path.join(dir, candidate);
    try {
      await fsp.lstat(full);
    } catch {
      return { full, name: candidate };
    }
  }
  const fallback = `${stem}-${Date.now()}${ext}`;
  return { full: path.join(dir, fallback), name: fallback };
}

async function listTransferFiles() {
  const out = [];
  for (const area of ALLOWED_FILE_AREAS) {
    const dir = resolveAreaDir(area);
    if (!dir) continue;
    let entries;
    try { entries = await fsp.readdir(dir, { withFileTypes: true }); } catch { continue; }
    for (const ent of entries) {
      if (ent.isSymbolicLink() || !ent.isFile()) continue;
      if (ent.name.startsWith('.') || /\.(lock|crdownload|part|tmp)$/i.test(ent.name)) continue;
      const full = path.join(dir, ent.name);
      try {
        const st = await fsp.lstat(full);
        if (!st.isFile() || st.isSymbolicLink()) continue;
        out.push({
          area,
          name: ent.name,
          size: st.size,
          mtimeMs: Math.round(st.mtimeMs),
        });
      } catch {}
    }
  }
  out.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return out;
}

async function handleFileUpload(req, res, url) {
  const dir = resolveAreaDir('Downloads');
  if (!dir) return sendJson(res, 500, { ok: false, error: 'DOWNLOADS_DIR_INVALID' });
  await fsp.mkdir(dir, { recursive: true });
  const rawName = req.headers['x-file-name'] || url.searchParams.get('name') || '';
  const safeName = sanitizeUploadFileName(rawName);
  const tmpPath = path.join(dir, `.cb-upload-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.tmp`);
  let total = 0;
  let failed = false;
  let writeStream = null;
  const cleanupTmp = async () => {
    try { await fsp.unlink(tmpPath); } catch {}
  };
  try {
    writeStream = fs.createWriteStream(tmpPath, { flags: 'wx', mode: 0o644 });
    await new Promise((resolve, reject) => {
      writeStream.on('error', reject);
      req.on('error', reject);
      req.on('aborted', () => reject(new Error('UPLOAD_ABORTED')));
      req.on('data', (chunk) => {
        if (failed) return;
        total += chunk.length;
        touchActivity();
        if (total > MAX_UPLOAD_BYTES) {
          failed = true;
          writeStream.destroy();
          reject(new Error('FILE_TOO_LARGE'));
          return;
        }
        if (!writeStream.write(chunk)) {
          req.pause();
          writeStream.once('drain', () => req.resume());
        }
      });
      req.on('end', () => {
        if (failed) return;
        writeStream.end(() => resolve());
      });
    });
    const dest = await uniqueDestPath(dir, safeName);
    await fsp.rename(tmpPath, dest.full);
    await fsp.chown(dest.full, 1000, 1000).catch(() => {});
    await fsp.chmod(dest.full, 0o644).catch(() => {});
    sendJson(res, 200, { ok: true, area: 'Downloads', name: dest.name, size: total });
  } catch (err) {
    try { writeStream?.destroy(); } catch {}
    await cleanupTmp();
    const code = err?.message === 'FILE_TOO_LARGE' ? 413 : 400;
    const msg = err?.message === 'FILE_TOO_LARGE' ? '文件超过 250 MB 上限' : (err?.message || '上传失败');
    if (!res.headersSent) sendJson(res, code, { ok: false, error: msg });
  }
}

async function handleShellInjectedSelkiesIndex(res) {
  const up = await fetch(`http://127.0.0.1:${CONFIG.selkiesPort}/`, {
    headers: { 'Accept-Encoding': 'identity' },
    signal: AbortSignal.timeout(8000),
  });
  if (!up.ok) {
    sendJson(res, 502, { ok: false, error: `SELKIES_HTTP_${up.status}` });
    return;
  }
  const html = await up.text();
  const injection = renderSelkiesShellInjection();
  const patched = /<\/head>/i.test(html)
    ? html.replace(/<\/head>/i, `${injection}</head>`)
    : `${injection}${html}`;
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(patched);
}

// --- Raw full-duplex HTTP + WebSocket reverse proxy ---
function proxyHttp(req, res, targetPort, overridePath = null, rewriteCdpHost = false) {
  const headers = { ...req.headers };
  delete headers.connection;
  headers.host = `127.0.0.1:${targetPort}`;
  if (rewriteCdpHost) {
    delete headers['accept-encoding'];
  }
  const upstreamReq = http.request({
    hostname: '127.0.0.1',
    port: targetPort,
    method: req.method,
    path: overridePath || req.url,
    headers,
  }, (upRes) => {
    if (rewriteCdpHost && (upRes.headers['content-type'] || '').includes('json')) {
      const chunks = [];
      upRes.on('data', (c) => chunks.push(c));
      upRes.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        const rewritten = raw
          .replaceAll(`127.0.0.1:${CONFIG.rawCdpPort}`, `127.0.0.1:${CONFIG.cdpPort}`)
          .replaceAll(`localhost:${CONFIG.rawCdpPort}`, `127.0.0.1:${CONFIG.cdpPort}`)
          .replaceAll('127.0.0.1:9222', `127.0.0.1:${CONFIG.cdpPort}`)
          .replaceAll('localhost:9222', `127.0.0.1:${CONFIG.cdpPort}`);
        const outHeaders = { ...upRes.headers };
        delete outHeaders['content-length'];
        delete outHeaders['content-encoding'];
        res.writeHead(upRes.statusCode || 200, outHeaders);
        res.end(rewritten);
      });
      return;
    }
    res.writeHead(upRes.statusCode || 200, upRes.headers);
    upRes.pipe(res);
  });
  upstreamReq.on('error', () => {
    if (!res.headersSent) sendJson(res, 502, { ok: false, error: 'UPSTREAM_UNAVAILABLE' });
    else try { res.end(); } catch {}
  });
  req.pipe(upstreamReq);
}

function proxyUpgradeRaw(req, socket, head, targetPort, trackCounter) {
  const upstream = net.connect(targetPort, '127.0.0.1', () => {
    let rawReq = `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`;
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      const k = req.rawHeaders[i];
      let v = req.rawHeaders[i + 1];
      if (k.toLowerCase() === 'host') v = `127.0.0.1:${targetPort}`;
      rawReq += `${k}: ${v}\r\n`;
    }
    rawReq += '\r\n';
    upstream.write(rawReq);
    if (head && head.length) upstream.write(head);
    upstream.pipe(socket);
    socket.pipe(upstream);
  });

  if (trackCounter === 'viewer') activeViewerSockets += 1;
  else if (trackCounter === 'cdp') activeCdpSockets += 1;
  touchActivity();

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (trackCounter === 'viewer') activeViewerSockets = Math.max(0, activeViewerSockets - 1);
    else if (trackCounter === 'cdp') activeCdpSockets = Math.max(0, activeCdpSockets - 1);
    touchActivity();
    try { upstream.destroy(); } catch {}
    try { socket.destroy(); } catch {}
  };
  socket.on('data', touchActivity);
  if (trackCounter === 'viewer') upstream.on('data', touchActivity);
  socket.on('close', cleanup);
  socket.on('error', cleanup);
  upstream.on('close', cleanup);
  upstream.on('error', cleanup);
}

// --- 1. Public HTTPS Gateway Server (127.0.0.1:18925) ---
const publicServer = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `https://${CONFIG.publicHost}`);
    const pathname = url.pathname;

    // Public static PWA assets & login page
    if (pathname === '/_cb/icon.svg' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' });
      res.end(renderIconSvg());
      return;
    }
    if (pathname === '/_cb/manifest.webmanifest' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(renderManifest());
      return;
    }
    if (pathname === '/_cb/login' && (req.method === 'GET' || req.method === 'HEAD')) {
      if (isAuthed(req)) {
        res.writeHead(302, { Location: '/' });
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(req.method === 'HEAD' ? '' : renderLoginHtml());
      return;
    }
    if (pathname === '/_cb/api/login' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      const ip = clientIp(req);
      if (!checkLoginRateLimit(ip)) {
        sendJson(res, 429, { ok: false, error: '尝试次数过多，请 10 分钟后再试' });
        return;
      }
      const ctype = String(req.headers['content-type'] || '');
      let password = '';
      if (ctype.includes('application/json')) {
        const body = await readJsonBody(req);
        password = String(body.password || '');
      } else {
        const raw = await readBody(req);
        password = new URLSearchParams(raw).get('password') || '';
      }
      if (!verifyPassword(password)) {
        recordLoginFail(ip);
        sendJson(res, 401, { ok: false, error: '密码错误' });
        return;
      }
      const token = signSessionToken();
      const secureFlag = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
      sendJson(res, 200, { ok: true }, {
        'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}${secureFlag}`,
      });
      return;
    }

    // Everything below requires valid session cookie
    if (!isAuthed(req)) {
      if (pathname.startsWith('/_cb/api/')) {
        sendJson(res, 401, { ok: false, error: 'AUTH_REQUIRED' });
      } else {
        res.writeHead(302, { Location: '/_cb/login', 'Cache-Control': 'no-store' });
        res.end();
      }
      return;
    }

    touchActivity();

    if (pathname === '/_cb/api/logout' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      sendJson(res, 200, { ok: true }, {
        'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
      });
      return;
    }
    if (pathname === '/_cb/api/status' && req.method === 'GET') {
      sendJson(res, 200, await getStatus());
      return;
    }
    if (pathname === '/_cb/api/wake' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      sendJson(res, 200, await wakeContainer());
      return;
    }
    if (pathname === '/_cb/api/sleep' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      sendJson(res, 200, await sleepContainer('user'));
      return;
    }

    // Mobile/desktop CDP helpers
    if (pathname === '/_cb/api/cdp/tabs' && req.method === 'GET') {
      const tabs = await listCdpPageTabs();
      sendJson(res, 200, {
        ok: true,
        tabs: tabs.map((t) => ({ id: t.id, title: t.title || '', url: t.url || '' })),
      });
      return;
    }
    if (pathname === '/_cb/api/cdp/activate' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      const body = await readJsonBody(req);
      const id = String(body.id || '').trim();
      if (!/^[A-Za-z0-9_-]{8,128}$/.test(id)) return sendJson(res, 400, { ok: false, error: 'INVALID_TAB_ID' });
      await wakeContainer();
      await fetch(`http://127.0.0.1:${CONFIG.rawCdpPort}/json/activate/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(4000) });
      sendJson(res, 200, { ok: true });
      return;
    }
    if (pathname === '/_cb/api/cdp/close' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      const body = await readJsonBody(req);
      const id = String(body.id || '').trim();
      if (!/^[A-Za-z0-9_-]{8,128}$/.test(id)) return sendJson(res, 400, { ok: false, error: 'INVALID_TAB_ID' });
      await wakeContainer();
      await fetch(`http://127.0.0.1:${CONFIG.rawCdpPort}/json/close/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(4000) });
      sendJson(res, 200, { ok: true });
      return;
    }
    if (pathname === '/_cb/api/cdp/open' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      const body = await readJsonBody(req);
      const targetUrl = String(body.url || '').trim();
      if (!/^https?:\/\//i.test(targetUrl)) return sendJson(res, 400, { ok: false, error: '仅支持 http/https 网址' });
      await wakeContainer();
      const r = await fetch(`http://127.0.0.1:${CONFIG.rawCdpPort}/json/new?${encodeURIComponent(targetUrl)}`, {
        method: 'PUT',
        signal: AbortSignal.timeout(5000),
      });
      const created = await r.json().catch(() => ({}));
      if (created?.id) {
        await fetch(`http://127.0.0.1:${CONFIG.rawCdpPort}/json/activate/${encodeURIComponent(created.id)}`, { signal: AbortSignal.timeout(4000) }).catch(() => {});
      }
      sendJson(res, 200, { ok: true, id: created?.id || null });
      return;
    }
    if (pathname === '/_cb/api/cdp/type' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      const body = await readJsonBody(req);
      const text = String(body.text || '');
      if (!text || text.length > 4096) return sendJson(res, 400, { ok: false, error: '输入内容为空或过长' });
      const wsUrl = await getActivePageWsUrl();
      await sendCdpCommand(wsUrl, 'Input.insertText', { text });
      if (body.enter) {
        const spec = KEY_MAP.Enter;
        await sendCdpCommand(wsUrl, 'Input.dispatchKeyEvent', { type: 'rawKeyDown', ...spec });
        await sendCdpCommand(wsUrl, 'Input.dispatchKeyEvent', { type: 'char', text: spec.text, unmodifiedText: spec.text });
        await sendCdpCommand(wsUrl, 'Input.dispatchKeyEvent', { type: 'keyUp', ...spec });
      }
      sendJson(res, 200, { ok: true });
      return;
    }
    if (pathname === '/_cb/api/cdp/nav' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      const body = await readJsonBody(req);
      const action = String(body.action || '').trim().toLowerCase();
      const wsUrl = await getActivePageWsUrl();
      if (action === 'reload') {
        await sendCdpCommand(wsUrl, 'Page.reload', {});
        sendJson(res, 200, { ok: true, navigated: true });
        return;
      }
      if (action === 'back' || action === 'forward') {
        const hist = await sendCdpCommand(wsUrl, 'Page.getNavigationHistory', {});
        const entries = Array.isArray(hist?.entries) ? hist.entries : [];
        const curIdx = Number(hist?.currentIndex ?? -1);
        const targetIdx = action === 'back' ? curIdx - 1 : curIdx + 1;
        if (targetIdx >= 0 && targetIdx < entries.length && entries[targetIdx]?.id != null) {
          await sendCdpCommand(wsUrl, 'Page.navigateToHistoryEntry', { entryId: entries[targetIdx].id });
          sendJson(res, 200, { ok: true, navigated: true });
        } else {
          sendJson(res, 200, { ok: true, navigated: false });
        }
        return;
      }
      sendJson(res, 400, { ok: false, error: 'UNSUPPORTED_NAV_ACTION' });
      return;
    }
    if (pathname === '/_cb/api/cdp/editables' && req.method === 'GET') {
      if (!(await isContainerRunning())) {
        sendJson(res, 200, { ok: true, running: false, topOffset: 96, activeEditable: false, activeHint: null, activeRect: null, rects: [] });
        return;
      }
      try {
        const wsUrl = await getActivePageWsUrl();
        const expr = `(() => {
          const NON_TEXT = new Set(['hidden','checkbox','radio','button','submit','reset','file','range','color','image']);
          const isEd = (el) => {
            if (!el || el.nodeType !== 1) return false;
            const tag = el.tagName;
            if (tag === 'TEXTAREA') return !el.disabled && !el.readOnly;
            if (tag === 'INPUT') return !NON_TEXT.has((el.type || 'text').toLowerCase()) && !el.disabled && !el.readOnly;
            if (el.isContentEditable) return true;
            const role = (el.getAttribute && el.getAttribute('role') || '').toLowerCase();
            return (role === 'textbox' || role === 'searchbox' || role === 'combobox') && el.getAttribute('aria-disabled') !== 'true';
          };
          const hintFor = (el) => {
            const im = (el.getAttribute && el.getAttribute('inputmode') || '').toLowerCase();
            const type = (el.type || '').toLowerCase();
            const inputMode = im || (type === 'number' ? 'decimal' : type === 'tel' ? 'tel' : type === 'email' ? 'email' : type === 'url' ? 'url' : type === 'search' ? 'search' : 'text');
            const ek = (el.getAttribute && el.getAttribute('enterkeyhint') || '').toLowerCase();
            const enterKeyHint = ek || (type === 'search' ? 'search' : type === 'url' ? 'go' : 'done');
            return { inputMode, enterKeyHint };
          };
          const topOffset = Math.max(0, Math.min(240, Math.round((window.outerHeight || 0) - (window.innerHeight || 0))));
          let active = document.activeElement;
          while (active && active.shadowRoot && active.shadowRoot.activeElement) active = active.shadowRoot.activeElement;
          const activeEditable = isEd(active);
          const activeHint = activeEditable ? hintFor(active) : null;
          let activeRect = null;
          if (activeEditable && active && typeof active.getBoundingClientRect === 'function') {
            const ar = active.getBoundingClientRect();
            if (ar.width >= 4 && ar.height >= 4) {
              activeRect = {
                x: Math.round(ar.left),
                y: Math.round(ar.top + topOffset),
                w: Math.round(ar.width),
                h: Math.round(ar.height),
              };
            }
          }
          const vw = window.innerWidth || 0;
          const vh = window.innerHeight || 0;
          const rects = [];
          const seen = new Set();
          const walk = (root, depth) => {
            if (!root || depth > 3 || rects.length >= 48) return;
            const nodes = root.querySelectorAll('input, textarea, [contenteditable], [role="textbox"], [role="searchbox"], [role="combobox"]');
            for (const el of nodes) {
              if (rects.length >= 48) break;
              if (seen.has(el) || !isEd(el)) continue;
              seen.add(el);
              const r = el.getBoundingClientRect();
              if (r.width < 12 || r.height < 12) continue;
              if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue;
              const cs = getComputedStyle(el);
              if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
              const h = hintFor(el);
              rects.push({
                x: Math.round(r.left),
                y: Math.round(r.top + topOffset),
                w: Math.round(r.width),
                h: Math.round(r.height),
                inputMode: h.inputMode,
                enterKeyHint: h.enterKeyHint,
              });
            }
            if (depth < 3 && rects.length < 48) {
              for (const host of root.querySelectorAll('*')) {
                if (host.shadowRoot) walk(host.shadowRoot, depth + 1);
                if (rects.length >= 48) break;
              }
            }
          };
          walk(document, 0);
          return { topOffset, activeEditable, activeHint, activeRect, rects };
        })()`;
        const evalRes = await sendCdpCommand(wsUrl, 'Runtime.evaluate', { expression: expr, returnByValue: true });
        const val = evalRes?.result?.value || { topOffset: 96, activeEditable: false, activeHint: null, activeRect: null, rects: [] };
        sendJson(res, 200, { ok: true, running: true, ...val });
      } catch {
        sendJson(res, 200, { ok: true, running: true, topOffset: 96, activeEditable: false, activeHint: null, activeRect: null, rects: [] });
      }
      return;
    }
    if (pathname === '/_cb/api/cdp/key' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      const body = await readJsonBody(req);
      const spec = KEY_MAP[String(body.key || '')];
      if (!spec) return sendJson(res, 400, { ok: false, error: 'UNSUPPORTED_KEY' });
      const wsUrl = await getActivePageWsUrl();
      await sendCdpCommand(wsUrl, 'Input.dispatchKeyEvent', { type: 'rawKeyDown', ...spec });
      if (spec.text) {
        await sendCdpCommand(wsUrl, 'Input.dispatchKeyEvent', { type: 'char', text: spec.text, unmodifiedText: spec.text });
      }
      await sendCdpCommand(wsUrl, 'Input.dispatchKeyEvent', { type: 'keyUp', ...spec });
      sendJson(res, 200, { ok: true });
      return;
    }

    // Unified File Transfer API (Downloads + Desktop inside container /config)
    if (pathname === '/_cb/api/files' && req.method === 'GET') {
      const files = await listTransferFiles();
      sendJson(res, 200, { ok: true, files });
      return;
    }
    if (pathname === '/_cb/api/files/upload' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      await handleFileUpload(req, res, url);
      return;
    }
    if (pathname === '/_cb/api/files/download' && req.method === 'GET') {
      const area = String(url.searchParams.get('area') || 'Downloads').trim();
      const name = String(url.searchParams.get('name') || '');
      const item = await resolveSafeExistingFile(area, name);
      if (!item) return sendJson(res, 404, { ok: false, error: '文件不存在' });
      const asciiName = item.name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Length': String(item.stat.size),
        'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(item.name)}`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      fs.createReadStream(item.full).pipe(res);
      return;
    }
    if (pathname === '/_cb/api/files/delete' && req.method === 'POST') {
      if (!requireSameOrigin(req, res)) return;
      const body = await readJsonBody(req);
      const area = String(body.area || 'Downloads').trim();
      const name = String(body.name || '');
      const item = await resolveSafeExistingFile(area, name);
      if (!item) return sendJson(res, 404, { ok: false, error: '文件不存在' });
      await fsp.unlink(item.full);
      sendJson(res, 200, { ok: true });
      return;
    }

    // Root PWA shell (unless ?raw=1 is passed by the inner iframe / direct bare viewer)
    if (pathname === '/' && req.method === 'GET' && url.searchParams.get('raw') !== '1') {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(renderShellHtml({ idleMinutes: Math.round(CONFIG.idleSleepMs / 60_000) }));
      return;
    }

    // Shell-managed inner Selkies frame (?raw=1&cb_shell=1): hides left sidebar from frame 0 & guards multi-device resize
    if (pathname === '/' && req.method === 'GET' && url.searchParams.get('raw') === '1' && url.searchParams.get('cb_shell') === '1') {
      await wakeContainer();
      await handleShellInjectedSelkiesIndex(res);
      return;
    }

    // All other paths (including bare /?raw=1 debug mode) proxy straight to Selkies (127.0.0.1:19224)
    await wakeContainer();
    const cleanPath = pathname === '/' && url.searchParams.get('raw') === '1' ? '/' : req.url;
    proxyHttp(req, res, CONFIG.selkiesPort, cleanPath, false);
  } catch (err) {
    if (!res.headersSent) sendJson(res, 500, { ok: false, error: err?.message || 'INTERNAL_ERROR' });
  }
});

publicServer.on('upgrade', async (req, socket, head) => {
  if (!isAuthed(req)) {
    socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  try {
    await wakeContainer();
    proxyUpgradeRaw(req, socket, head, CONFIG.selkiesPort, 'viewer');
  } catch {
    socket.write('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n');
    socket.destroy();
  }
});

// --- 2. Local-only Auto-Wake CDP Proxy (127.0.0.1:19222) ---
const cdpServer = http.createServer(async (req, res) => {
  try {
    await wakeContainer();
    proxyHttp(req, res, CONFIG.rawCdpPort, req.url, true);
  } catch (err) {
    if (!res.headersSent) sendJson(res, 502, { ok: false, error: err?.message || 'CDP_WAKE_FAILED' });
  }
});

cdpServer.on('upgrade', async (req, socket, head) => {
  try {
    await wakeContainer();
    proxyUpgradeRaw(req, socket, head, CONFIG.rawCdpPort, 'cdp');
  } catch {
    socket.write('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n');
    socket.destroy();
  }
});

// --- 3. Local-only Internal Admin API (127.0.0.1:18926) ---
const adminServer = http.createServer(async (req, res) => {
  try {
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!timingSafeEqualStr(token, CONFIG.internalToken)) {
      sendJson(res, 401, { ok: false, error: 'UNAUTHORIZED' });
      return;
    }
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (url.pathname === '/internal/status' && req.method === 'GET') {
      sendJson(res, 200, await getStatus());
      return;
    }
    if (url.pathname === '/internal/wake' && req.method === 'POST') {
      sendJson(res, 200, await wakeContainer());
      return;
    }
    if (url.pathname === '/internal/sleep' && req.method === 'POST') {
      sendJson(res, 200, await sleepContainer('internal'));
      return;
    }
    if (url.pathname === '/internal/maintenance' && req.method === 'POST') {
      const dryRun = url.searchParams.get('dry_run') === '1';
      sendJson(res, 200, await runMaintenance({ dryRun }));
      return;
    }
    sendJson(res, 404, { ok: false, error: 'NOT_FOUND' });
  } catch (err) {
    if (!res.headersSent) sendJson(res, 500, { ok: false, error: err?.message || 'INTERNAL_ERROR' });
  }
});

// --- Idle Auto-Sleep Watchdog ---
setInterval(async () => {
  try {
    if (wakeInFlight || sleepInFlight) return;
    const running = await isContainerRunning();
    if (!running) return;
    if (activeViewerSockets > 0) {
      touchActivity();
      return;
    }
    if (Date.now() - lastActivityAt >= CONFIG.idleSleepMs) {
      await sleepContainer('idle-timeout');
    }
  } catch (err) {
    console.error('[cloud-browser] Idle watchdog error:', err?.message || err);
  }
}, 30_000).unref();

publicServer.listen(CONFIG.publicPort, '127.0.0.1', () => {
  console.log(`[cloud-browser] Public gateway listening on 127.0.0.1:${CONFIG.publicPort}`);
});
cdpServer.listen(CONFIG.cdpPort, '127.0.0.1', () => {
  console.log(`[cloud-browser] Auto-wake CDP proxy listening on 127.0.0.1:${CONFIG.cdpPort}`);
});
adminServer.listen(CONFIG.adminPort, '127.0.0.1', () => {
  console.log(`[cloud-browser] Internal admin listening on 127.0.0.1:${CONFIG.adminPort}`);
});
