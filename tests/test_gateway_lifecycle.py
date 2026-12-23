"""Drive the real HTTP gateway against a private directory and a stub Docker CLI."""
import http.client
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import tempfile
import time
import unittest


class MaintenanceGatewayTests(unittest.TestCase):
    def test_live_release_retry_and_docker_failure(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            profile = root / 'config'
            entry = profile / 'chrome-profile/Default/Cache/data'
            entry.parent.mkdir(parents=True)
            entry.write_text('disposable')
            state = root / 'state'
            state.write_text('running')
            cli = root / 'docker'
            cli.write_text("""#!/bin/sh
set -eu
readstate=$(cat "$FIXTURE_STATE")
if [ "$readstate" = error ]; then exit 8; fi
case "$1" in
  inspect) case "$3" in
    *State.Status*) echo "$readstate" ;;
    *State.Running*) if [ "$readstate" = running ]; then echo true; else echo false; fi ;;
    *) exit 7 ;;
    esac ;;
  stop) echo exited >"$FIXTURE_STATE" ;;
  *) exit 5 ;;
esac
""")
            cli.chmod(0o700)
            ports = ['CB_ADMIN_PORT', 'CB_PUBLIC_PORT', 'CB_CDP_PORT']
            sockets = [socket.socket() for _ in ports]
            env = {'CB_CONFIG_DIR': str(profile), 'CB_INTERNAL_TOKEN': 'fixture-only',
                   'CB_PASSWORD_HASH': 'fixture', 'CB_PASSWORD_SALT': 'fixture',
                   'CB_SESSION_SECRET': 'fixture', 'CB_RESTART_PLAYWRIGHT_ON_WAKE': '0',
                   'CB_ENSURE_SCRIPT': '/bin/false', 'CB_CONTAINER_NAME': 'fixture',
                   'FIXTURE_STATE': str(state), 'PATH': str(root) + ':/usr/bin:/bin'}
            for key, sock in zip(ports, sockets):
                sock.bind(('127.0.0.1', 0))
                env[key] = str(sock.getsockname()[1])
            for sock in sockets:
                sock.close()
            gateway = Path(__file__).resolve().parents[1] / 'cloud-browser/gateway.mjs'
            proc = subprocess.Popen([shutil.which('node'), str(gateway)], env=env, cwd=d,
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

            def request(route, auth='fixture-only'):
                conn = http.client.HTTPConnection('127.0.0.1', int(env['CB_ADMIN_PORT']), timeout=3)
                try:
                    conn.request('GET' if route == 'status' else 'POST', '/internal/' + route,
                                 headers={'Authorization': 'Bearer ' + auth})
                    res = conn.getresponse()
                    return res.status, json.loads(res.read())
                finally:
                    conn.close()
            try:
                for _ in range(100):
                    try:
                        self.assertEqual(request('status', 'wrong')[0], 401)
                        break
                    except ConnectionRefusedError:
                        time.sleep(.05)
                self.assertTrue(request('status')[1]['running'])
                self.assertTrue(request('maintenance?dry_run=1')[1]['cache_deferred'])
                self.assertFalse(request('status')[1]['cacheMaintenancePending'])
                self.assertTrue(request('maintenance')[1]['cache_deferred'])
                self.assertTrue(request('status')[1]['cacheMaintenancePending'])
                self.assertTrue(entry.exists())
                self.assertTrue(request('sleep')[1]['stopped'])
                self.assertFalse(entry.exists())
                self.assertFalse(request('status')[1]['cacheMaintenancePending'])
                entry.write_text('discard when stopped')
                state.write_text('error')
                self.assertEqual(request('maintenance')[0], 500)
                self.assertTrue(entry.exists())
                state.write_text('exited')
                self.assertEqual(request('maintenance?dry_run=1')[1]['cache_removed'], 1)
                self.assertTrue(entry.exists())
                self.assertEqual(request('maintenance')[1]['cache_removed'], 1)
                self.assertEqual(request('maintenance')[1]['cache_removed'], 0)
            finally:
                proc.terminate()
                proc.wait(timeout=3)
