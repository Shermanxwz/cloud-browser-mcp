#!/usr/bin/env bash
# Auto-Cleaner host plugin, installed only with the Cloud Browser gateway.
set -Eeuo pipefail
[[ $EUID == 0 ]] || exit 2
case "$#:${1:-}" in
    0:) dry=0 ;;
    1:--dry-run) dry=1 ;;
    *) exit 2 ;;
esac

# Keep credentials out of argv. Only talk to the loopback gateway, never follow redirects.
exec timeout 55s /usr/bin/python3 -I -B - "$dry" <<'PY'
import http.client
import json
import os
import pwd
import re
import stat
import sys
import time

dry = sys.argv[1] == '1'
label = 'DRY-RUN' if dry else 'OK'
local = {'ext2', 'ext3', 'ext4', 'btrfs', 'xfs', 'tmpfs', 'zfs', 'overlay', 'f2fs'}
flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_DIRECTORY
protected = ('.lock', '.keep', '.part', '.tmp', '.crdownload')

def mounts():
    def decode(s):
        return re.sub(r'\\([0-7]{3})', lambda m: chr(int(m[1], 8)), s)
    result = {}
    with open('/proc/self/mountinfo') as stream:
        for line in stream:
            a, b = line.split(' - ', 1)
            vals = a.split()
            path = decode(vals[4])
            valid = b.split()[0] in local and vals[3] == '/' and path not in result
            result[path] = valid
    if not result.get('/'):
        raise RuntimeError('unknown root')
    return result

def gateway():
    path = '/opt/cloud-browser/env'
    table = mounts()
    for part in ('/opt', '/opt/cloud-browser', path):
        if part in table or os.path.islink(part):
            raise RuntimeError('unsafe env path')
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)) as f:
        st = os.fstat(f.fileno())
        if not stat.S_ISREG(st.st_mode) or st.st_uid or st.st_mode & 0o077 or st.st_size > 65536:
            raise RuntimeError('unsafe env file')
        token = next(line.split('=', 1)[1].strip() for line in f if line.startswith('CB_INTERNAL_TOKEN='))
    if not token:
        raise RuntimeError('empty token')
    conn = http.client.HTTPConnection('127.0.0.1', 18926, timeout=32)
    try:
        conn.request('POST', '/internal/maintenance' + ('?dry_run=1' if dry else ''),
                     headers={'Authorization': 'Bearer ' + token})
        res = conn.getresponse()
        if res.status != 200:
            raise RuntimeError('gateway error')
        data = json.loads(res.read(4096))
        if data.get('ok') is not True or data.get('dry_run') is not dry:
            raise RuntimeError('invalid gateway result')
        print(label, 'cloud-browser maintenance:', json.dumps({k: v for k, v in data.items()
              if k in ('cache_removed', 'downloads_removed', 'bytes_saved', 'cache_deferred',
                       'container_running') and type(v) in (bool, int)}))
    finally:
        conn.close()

def outputs(private_tmp='/tmp', var_tmp='/var/tmp'):
    table = mounts()
    owners = {0}
    try:
        owners.add(pwd.getpwnam('playwrightmcp').pw_uid)
    except KeyError:
        pass
    budget, folders, removed, size = 50000, 0, 0, 0
    deadline = time.monotonic() + 14
    cutoff = time.time() - 7 * 86400
    def step():
        nonlocal budget
        budget -= 1
        if budget < 0 or time.monotonic() > deadline:
            raise RuntimeError('output scan limit')
    def prune(fd, path, depth):
        nonlocal removed, size
        if depth > 24:
            raise RuntimeError('output tree too deep')
        items = []
        with os.scandir(fd) as entries:
            for e in entries:
                step()
                if e.name in ('.keep', '.log-cleanup.keep'):
                    return
                if not e.name.lower().endswith(protected) and e.name != 'LOCK':
                    items.append(e.name)
        for name in items:
            step()
            p = os.path.join(path, name)
            if p in table:
                continue
            st = os.stat(name, dir_fd=fd, follow_symlinks=False)
            if stat.S_ISDIR(st.st_mode):
                child = os.open(name, flags, dir_fd=fd)
                try:
                    prune(child, p, depth + 1)
                finally:
                    os.close(child)
            elif stat.S_ISREG(st.st_mode) and st.st_nlink == 1 and st.st_mtime < cutoff:
                current = os.stat(name, dir_fd=fd, follow_symlinks=False)
                if current != st or current.st_ctime_ns != st.st_ctime_ns:
                    continue
                if not dry:
                    os.unlink(name, dir_fd=fd)
                removed += 1
                size += st.st_size
    for root in (private_tmp, var_tmp):
        if (root == var_tmp and '/var' in table) or not table.get(root, True) or os.path.realpath(root) != root:
            continue
        candidates = [('playwright-mcp',)] if root == var_tmp else []
        with os.scandir(root) as entries:
            for e in entries:
                step()
                if re.fullmatch(r'systemd-private-[a-f0-9]+-playwright-mcp[-\w]*\.service-[\w]+', e.name):
                    candidates.append((e.name, 'tmp', 'playwright-mcp'))
        for parts in candidates:
            path = root
            fd = os.open(root, flags)
            try:
                for name in parts:
                    path = os.path.join(path, name)
                    if path in table:
                        break
                    try:
                        next_fd = os.open(name, flags, dir_fd=fd)
                    except (NotADirectoryError, FileNotFoundError):
                        break
                    os.close(fd)
                    fd = next_fd
                    info = os.fstat(fd)
                    if name == 'playwright-mcp' and info.st_uid not in owners:
                        break
                    if name.startswith('systemd-private-') and (info.st_uid or info.st_mode & 0o022):
                        break
                else:
                    folders += 1
                    prune(fd, path, 0)
            finally:
                os.close(fd)
    print(label, 'playwright-mcp outputs (>7d):', removed, 'file(s),', size, 'byte(s) across', folders, 'dir(s)')

failed = False
for task in (gateway, outputs):
    try:
        task()
    except Exception as error:
        print('ERROR cloud-browser', task.__name__, type(error).__name__, file=sys.stderr)
        failed = True
sys.exit(1 if failed else 0)
PY
