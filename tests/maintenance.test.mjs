import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { checkMounts, createBrowserMaintenance, lifecycleQueue } from '../cloud-browser/maintenance.mjs';

const mounts = '1 0 8:1 / / rw - ext4 /dev/fixture rw\n';
const profile = 'chrome-profile/Default/';
const cache = profile + 'Cache/Cache_Data/entry';
const day = 86_400_000;
async function fixture(t) {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'cweb-browser-maint-'));
  t.after(() => fs.rm(home, { recursive: true, force: true }));
  const dir = path.join(home, 'config');
  await fs.mkdir(dir);
  const state = { status: 'exited', mounts };
  const service = createBrowserMaintenance({
    configDir: dir, inspect: async () => state.status, mountInfo: async () => state.mounts,
  });
  const file = async (rel, age = 0, contents = 'abc') => {
    const dst = path.join(dir, rel);
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.writeFile(dst, contents);
    const date = new Date(Date.now() - age * day);
    await fs.utimes(dst, date, date);
    return dst;
  };
  const exists = async rel => Boolean(await fs.lstat(path.join(dir, rel)).catch(() => null));
  return { service, dir, state, file, exists };
}

test('only stopped Chrome caches and aged files are pruned, with matching dry-run counts', async t => {
  const { file, exists, service } = await fixture(t);
  const keep = [profile + 'Cookies', profile + 'Login Data', profile + 'Session Storage/data',
    profile + 'Service Worker/CacheStorage/offline', profile + 'Bookmarks', profile + 'Preferences',
    profile + 'Shared Dictionary/db', 'Desktop/notes', 'Downloads/partial.crdownload', 'Downloads/file.tmp',
    'Downloads/a.part', 'Downloads/archive/.keep', 'Downloads/archive/file', 'Downloads/q/.log-cleanup.keep',
    'Downloads/q/pinned', 'chrome-profile/Default/Cache/LOCK', '.cache/custom/data'];
  for (const name of keep) await file(name, 80);
  const remove = [cache, 'chrome-profile/GPUPersistentCache/GPUCache/data', 'chrome-profile/Crash Reports/old',
    'Downloads/a (1).zip', '.cache/fontconfig/stale'];
  for (const name of remove) await file(name, 8);
  await file('Downloads/current', 6);
  await file('chrome-profile/Crash Reports/new', 2);
  const preview = await service.run({ dryRun: true });
  assert.equal(preview.cache_removed, 4);
  assert.equal(preview.downloads_removed, 1);
  assert.equal(preview.bytes_saved, 15);
  for (const f of remove) assert.equal(await exists(f), true);
  assert.deepEqual(await service.run(), { ...preview, dry_run: false });
  for (const f of remove) assert.equal(await exists(f), false);
  for (const f of [...keep, 'Downloads/current', 'chrome-profile/Crash Reports/new']) assert.equal(await exists(f), true, f);
  assert.equal((await service.run()).bytes_saved, 0);
});

test('live or unknown browser state never authorizes cache cleanup, retry once after sleep', async t => {
  const { state, file, exists, service } = await fixture(t);
  await file(cache);
  for (const status of ['failed', 'restarting', 'paused', '', null]) {
    state.status = status;
    await assert.rejects(service.run(), /STATE_UNKNOWN/);
    assert.equal(await exists(cache), true);
  }
  state.status = 'running';
  await service.run({ dryRun: true });
  assert.equal(service.pending(), false);
  assert.equal((await service.run()).cache_deferred, true);
  assert.equal(service.pending(), true);
  assert.equal(await exists(cache), true);
  state.status = 'exited';
  await file('Downloads/wait', 8);
  assert.equal((await service.afterSleep()).cache_removed, 1);
  assert.equal(await exists('Downloads/wait'), true);
  assert.equal(service.afterSleep(), null);
});

test('state changes after scanning and Docker failures leave the profile untouched', async t => {
  const { dir, file, exists } = await fixture(t);
  await file(cache);
  let checks = 0;
  const service = createBrowserMaintenance({
    configDir: dir, inspect: async () => checks++ ? 'running' : 'exited', mountInfo: async () => mounts,
  });
  await assert.rejects(service.run(), /STATE_CHANGED/);
  const offline = createBrowserMaintenance({ configDir: dir, inspect: async () => { throw new Error('Docker offline'); } });
  await assert.rejects(offline.run(), /Docker offline/);
  assert.equal(await exists(cache), true);
});

test('reject nested mounts, bind mounts, remote roots and indeterminate topology', () => {
  const root = '/opt/test browser/config';
  const escaped = root.replace(' ', '\\040');
  checkMounts(root, mounts);
  for (const line of [
    '2 1 8:1 /tmp/example ' + escaped + ' rw - ext4 disk rw',
    '2 1 8:1 / ' + escaped + '/Downloads rw - ext4 disk rw',
    '2 1 8:1 / ' + escaped + ' rw - ext4 disk rw',
    '2 1 0:2 / ' + escaped + ' rw - fuse.sshfs remote rw',
  ]) assert.throws(() => checkMounts(root, mounts + line), /MOUNT/);
  assert.throws(() => checkMounts(root, ''), /MOUNT/);
});

test('a link in a parent directory, hard links and leaf symlinks cannot erase other files', async t => {
  const { dir, service, exists, file } = await fixture(t);
  const target = await file('outside/Cache/data', 30);
  await fs.symlink(path.join(dir, 'outside'), path.join(dir, 'chrome-profile'));
  await assert.rejects(service.run(), /UNSAFE_BROWSER_DIRECTORY/);
  await fs.unlink(path.join(dir, 'chrome-profile'));
  await fs.mkdir(path.join(dir, 'Downloads'));
  await fs.link(target, path.join(dir, 'Downloads/hard'));
  await fs.symlink(target, path.join(dir, 'Downloads/soft'));
  await service.run();
  for (const name of ['outside/Cache/data', 'Downloads/hard', 'Downloads/soft']) assert.equal(await exists(name), true);
});

test('preserve indexed component packages and malformed indexes, age out only unindexed payloads', async t => {
  const { service, file, exists } = await fixture(t);
  const dir = 'chrome-profile/component_crx_cache/';
  const keep = 'a'.repeat(64);
  const stale = 'b'.repeat(64);
  const recent = 'c'.repeat(64);
  await file(dir + keep, 50);
  await file(dir + stale, 32);
  await file(dir + recent, 29);
  await file(dir + 'metadata.json', 50, '{');
  assert.equal((await service.run()).cache_removed, 0);
  for (const hashes of [[], { unexpected: true }]) {
    await file(dir + 'metadata.json', 45, JSON.stringify({ hashes }));
    assert.equal((await service.run()).cache_removed, 0);
  }
  await file(dir + 'metadata.json', 45, JSON.stringify({ hashes: { [keep.toUpperCase()]: {} } }));
  assert.equal((await service.run()).cache_removed, 1);
  assert.equal(await exists(dir + stale), false);
  for (const name of [keep, recent, 'metadata.json']) assert.equal(await exists(dir + name), true);
});

test('wake waits for a pending maintenance transition, failures do not block subsequent transitions', async () => {
  const order = [];
  const enqueue = lifecycleQueue();
  const gate = Promise.withResolvers();
  const first = enqueue(async () => { order.push('start'); await gate.promise; order.push('end'); });
  const wake = enqueue(() => order.push('wake'));
  await Promise.resolve();
  assert.deepEqual(order, ['start']);
  gate.resolve();
  await Promise.all([first, wake]);
  await assert.rejects(enqueue(() => { throw new Error('fixture'); }), /fixture/);
  await enqueue(() => order.push('next'));
  assert.deepEqual(order, ['start', 'end', 'wake', 'next']);
});

test('keep markers cover the profile and specific ancestors without protecting unrelated downloads', async t => {
  const { service, exists, file } = await fixture(t);
  await file(cache);
  await file('chrome-profile/Default/.log-cleanup.keep', 50);
  await file('Downloads/old', 20);
  assert.equal((await service.run({ dryRun: true })).cache_removed, 0);
  const result = await service.run();
  assert.equal(result.cache_removed, 0);
  assert.equal(result.downloads_removed, 1);
  assert.ok(await exists(cache));
  await file('Downloads/next', 20);
  await file('chrome-profile/ShaderCache/entry');
  await file('.keep');
  assert.equal((await service.run()).bytes_saved, 0);
  assert.ok(await exists('Downloads/next'));
  assert.ok(await exists('chrome-profile/ShaderCache/entry'));
});

test('a download pinned after previewing candidates cannot be removed from a nested folder', async t => {
  const { dir, file, exists } = await fixture(t);
  const name = 'Downloads/session/part1/report.txt';
  await file(name, 31);
  let checks = 0;
  const service = createBrowserMaintenance({
    configDir: dir, mountInfo: async () => mounts,
    inspect: async () => {
      if (++checks === 2) await file('Downloads/session/.keep');
      return 'running';
    },
  });
  assert.equal((await service.run()).downloads_removed, 0);
  assert.ok(await exists(name));
});

test('a changed package index keeps newly referenced and uncertain packages until the next pass', async t => {
  const { dir, file, exists } = await fixture(t);
  const rel = 'chrome-profile/extensions_crx_cache/';
  const hash = 'a'.repeat(64);
  const index = rel + 'metadata.json';
  for (const next of [JSON.stringify({ hashes: { [hash]: {} } }), '{', null]) {
    await file(rel + hash, 31);
    await file(index, 40, JSON.stringify({ hashes: { ['b'.repeat(64)]: {} } }));
    let checks = 0;
    const service = createBrowserMaintenance({
      configDir: dir, mountInfo: async () => mounts,
      inspect: async () => {
        if (++checks === 2) {
          if (next === null) await fs.unlink(path.join(dir, index));
          else await file(index, 0, next);
        }
        return 'exited';
      },
    });
    assert.equal((await service.run()).cache_removed, 0);
    assert.ok(await exists(rel + hash));
  }
});

test('a partial mount list without the root cannot authorize browser maintenance', () => {
  const dir = '/opt/example/config';
  assert.throws(() => checkMounts(dir, '2 1 8:2 / /opt rw - ext4 disk rw\n'), /MOUNT/);
  assert.throws(() => checkMounts(dir, mounts + '3 2 8:3 / /tmp rw - ext4\n'), /MOUNT/);
});

test('a Docker network namespace mount is valid outside the profile and rejected inside it', () => {
  const dir = '/opt/example/config';
  const nsfs = (at) => mounts + '3 1 0:4 net:[40000] ' + at + ' rw - nsfs nsfs rw\n';
  checkMounts(dir, nsfs('/run/docker/netns/example'));
  assert.throws(() => checkMounts(dir, nsfs(dir + '/nested')), /UNSAFE_BROWSER_MOUNT/);
});

test('an exchanged profile root aborts deletion and a concurrently removed file saves zero bytes', async t => {
  const { dir, file, exists } = await fixture(t);
  await file(cache);
  let checks = 0;
  const swap = createBrowserMaintenance({
    configDir: dir, mountInfo: async () => mounts,
    inspect: async () => {
      if (++checks === 2) {
        await fs.rename(dir, dir + '-old');
        await file(cache);
      }
      return 'exited';
    },
  });
  await assert.rejects(swap.run(), /ROOT_CHANGED/);
  assert.ok(await exists(cache));
  const gone = createBrowserMaintenance({
    configDir: dir, mountInfo: async () => mounts,
    inspect: async () => {
      if (++checks === 4) await fs.unlink(path.join(dir, cache));
      return 'exited';
    },
  });
  assert.equal((await gone.run()).bytes_saved, 0);
});
