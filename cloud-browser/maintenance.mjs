import fs from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';

const DAY = 86_400_000;
const VOLATILE = [
  'chrome-profile/Default/Cache',
  'chrome-profile/Default/Code Cache',
  'chrome-profile/Default/GPUCache',
  'chrome-profile/Default/DawnGraphiteCache',
  'chrome-profile/Default/DawnWebGPUCache',
  'chrome-profile/GPUPersistentCache/GPUCache',
  'chrome-profile/ShaderCache',
  'chrome-profile/GrShaderCache',
  'chrome-profile/GraphiteDawnCache',
  'chrome-profile/BrowserMetrics',
];
const AGED = [
  ['chrome-profile/Crash Reports', 3],
  ['.cache/fontconfig', 7],
  ['.cache/mesa_shader_cache_db', 7],
];
const PACKAGES = ['chrome-profile/component_crx_cache', 'chrome-profile/extensions_crx_cache'];
const LOCAL = new Set(['ext2', 'ext3', 'ext4', 'btrfs', 'xfs', 'tmpfs', 'zfs', 'overlay', 'f2fs']);
const decodeMount = value => value.replace(/\\([0-7]{3})/g, (_, s) => String.fromCharCode(parseInt(s, 8)));
const contains = (base, value) => base === '/' || base === value || value.startsWith(base + '/');

export function checkMounts(root, input) {
  const rows = input.trim().split('\n').map(line => {
    const [left, right] = line.split(' - ');
    const args = left?.split(' ');
    if (!/^\d+ \d+ \d+:\d+ \S+ \/\S* \S+/.test(left) || !/^\S+ \S+ \S+/.test(right || '')) {
      throw new Error('MOUNT_TABLE_UNAVAILABLE');
    }
    return { path: decodeMount(args[4]), root: decodeMount(args[3]), device: args[2], type: right.split(' ')[0] };
  });
  if (rows.filter(r => r.path === '/').length !== 1) throw new Error('MOUNT_TABLE_UNAVAILABLE');
  const parent = rows.filter(r => contains(r.path, root)).sort((a, b) => b.path.length - a.path.length)[0];
  if (!parent || !LOCAL.has(parent.type) || parent.root !== '/'
    || rows.some(r => r !== parent && (contains(root, r.path) || r.path === parent.path
      || (r.device === parent.device && r.root === parent.root && r.path.length < parent.path.length)))) {
    throw new Error('UNSAFE_BROWSER_MOUNT');
  }
}

// Wake, sleep, and both maintenance entry points share a single transition queue.
export function lifecycleQueue() {
  let tail = Promise.resolve();
  return fn => {
    const job = tail.then(fn);
    tail = job.catch(() => {});
    return job;
  };
}

const KEEP = ['.keep', '.log-cleanup.keep'];

async function entryStat(file) {
  try { return await fs.lstat(file); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

async function inspectDirectory(dir, device, protectedRoot) {
  let current = '/';
  let st;
  for (const part of dir.split('/').filter(Boolean)) {
    current = path.join(current, part);
    st = await entryStat(current);
    if (!st) return null;
    if (!st.isDirectory() || st.isSymbolicLink()) throw new Error('UNSAFE_BROWSER_DIRECTORY');
    // A keep marker also protects children reached directly via the allowlist.
    if (protectedRoot && contains(protectedRoot, current)) {
      for (const name of KEEP) if (await entryStat(path.join(current, name))) return null;
    }
  }
  if (!st || (device !== undefined && st.dev !== device)) throw new Error('BROWSER_DEVICE_CHANGED');
  return st;
}

const same = (a, b) => a.dev === b.dev && a.ino === b.ino &&
  a.ctimeMs === b.ctimeMs && a.mtimeMs === b.mtimeMs && a.size === b.size && b.nlink === 1;
const pinned = name => /\.(?:lock|crdownload|part|tmp|keep)$/i.test(name) || name === 'LOCK';

async function scan(target, device, budget, files, cutoff, kind, index, depth = 0) {
  if (depth > 32 || Date.now() > budget.deadline) throw new Error('BROWSER_MAINTENANCE_LIMIT');
  if (!await inspectDirectory(target, device, budget.root)) return;
  const children = [];
  const directory = await fs.opendir(target);
  for await (const entry of directory) {
    if (--budget.entries < 0 || Date.now() > budget.deadline) throw new Error('BROWSER_MAINTENANCE_LIMIT');
    if (KEEP.includes(entry.name)) return;
    if (!entry.isSymbolicLink() && !pinned(entry.name)) children.push(entry.name);
  }
  for (const name of children) {
    if (Date.now() > budget.deadline) throw new Error('BROWSER_MAINTENANCE_LIMIT');
    const full = path.join(target, name);
    const st = await fs.lstat(full);
    if (st.dev !== device) throw new Error('BROWSER_DEVICE_CHANGED');
    if (st.isDirectory() && !index) {
      await scan(full, device, budget, files, cutoff, kind, index, depth + 1);
    } else if (st.isFile() && st.nlink === 1 && st.mtimeMs < cutoff) {
      if (index && (!/^[0-9a-f]{64}$/i.test(name) || index.hashes.has(name.toLowerCase()))) continue;
      files.push({ full, st, kind, index });
    }
  }
}

async function packageIndex(dir, device, root) {
  if (!await inspectDirectory(dir, device, root)) return null;
  const file = path.join(dir, 'metadata.json');
  try {
    const st = await fs.lstat(file);
    if (!st.isFile() || st.dev !== device || st.nlink !== 1 || st.size > 4 * 1024 * 1024) return null;
    const handle = await fs.open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      if (!same(st, await handle.stat())) return null;
      const parsed = JSON.parse(await handle.readFile('utf8'));
      if (!parsed?.hashes || typeof parsed.hashes !== 'object' || Array.isArray(parsed.hashes)
        || !same(st, await handle.stat())) return null;
      const ids = Object.keys(parsed.hashes);
      if (!ids.every(key => /^[a-f0-9]{64}$/i.test(key))) return null;
      return { file, st, hashes: new Set(JSON.stringify(parsed).toLowerCase().match(/[a-f0-9]{64}/g) || []) };
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
}

// Chrome's Service Worker storage, dictionaries, extension state, sessions,
// bookmarks, preferences and credential stores are outside the allowlist.
export function createBrowserMaintenance({ configDir, inspect, mountInfo = () => fs.readFile('/proc/self/mountinfo', 'utf8') }) {
  const root = path.resolve(configDir);
  let pending = false;
  async function run({ dryRun = false, cachesOnly = false } = {}) {
    const status = await inspect();
    if (!['running', 'exited', 'created'].includes(status)) throw new Error('BROWSER_STATE_UNKNOWN');
    const running = status === 'running';
    if (root.split('/').filter(Boolean).length < 2) throw new Error('UNSAFE_BROWSER_ROOT');
    checkMounts(root, await mountInfo());
    const base = await inspectDirectory(root);
    if (!base) throw new Error('BROWSER_PROFILE_UNAVAILABLE');
    const now = Date.now();
    const budget = { root, entries: 50000, deadline: now + 14000 };
    const files = [];
    if (!cachesOnly) await scan(path.join(root, 'Downloads'), base.dev, budget, files, now - 7 * DAY, 'downloads');
    if (!running) {
      for (const [rel, days] of [...VOLATILE.map(rel => [rel, 0]), ...AGED]) {
        await scan(path.join(root, rel), base.dev, budget, files, days ? now - days * DAY : Infinity, 'cache');
      }
      for (const rel of PACKAGES) {
        const dir = path.join(root, rel);
        const index = await packageIndex(dir, base.dev, root);
        if (index) await scan(dir, base.dev, budget, files, now - 30 * DAY, 'cache', index);
      }
    }

    const result = { ok: true, dry_run: dryRun, container_running: running, cache_deferred: running,
      cache_removed: 0, downloads_removed: 0, bytes_saved: 0 };
    if (!dryRun) {
      if (await inspect() !== status) throw new Error('BROWSER_STATE_CHANGED');
      checkMounts(root, await mountInfo());
      if ((await inspectDirectory(root, base.dev))?.ino !== base.ino) throw new Error('BROWSER_ROOT_CHANGED');
    }
    for (const { full, st, kind, index } of files) {
      if (!dryRun) {
        if (Date.now() > budget.deadline) throw new Error('BROWSER_MAINTENANCE_LIMIT');
        const parent = await inspectDirectory(path.dirname(full), base.dev, root);
        if (!parent) continue;
        // A replaced or missing index invalidates the scan, even if the package is unchanged.
        if (index) {
          const meta = await entryStat(index.file);
          if (!meta?.isFile() || !same(index.st, meta)) continue;
        }
        const current = await entryStat(full);
        if (!current?.isFile() || !same(st, current)) continue;
        await fs.unlink(full);
      }
      if (kind === 'downloads') result.downloads_removed++;
      else result.cache_removed++;
      result.bytes_saved += st.size;
    }
    if (!dryRun) pending = running;
    return result;
  }
  return { run, afterSleep: () => pending ? run({ cachesOnly: true }) : null, pending: () => pending };
}
