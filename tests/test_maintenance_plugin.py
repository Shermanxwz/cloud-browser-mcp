import contextlib
import io
import os
from pathlib import Path
import tempfile
import time
import unittest
from unittest.mock import patch

PLUGIN = Path(__file__).resolve().parents[1] / 'deploy/cloud-browser/cloud-browser-cache.sh'
SOURCE = PLUGIN.read_text().split("<<'PY'\n", 1)[1].rsplit('\nPY', 1)[0]

class OutputCleanupTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.base = self.root / 'playwright-mcp'
        self.base.mkdir()
        scope = {}
        source = SOURCE.split('\nfailed = False', 1)[0]
        (self.root / 'tmp').mkdir()
        with patch('sys.argv', ['-', '1']):
            exec(compile(source, str(PLUGIN), 'exec'), scope)
        self.ns = scope
        self.ns['mounts'] = lambda: {'/': True}
        self.output = io.StringIO()

    def old(self, rel):
        f = self.base / rel
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text('fixture')
        then = time.time() - 9 * 86400
        os.utime(f, (then, then))
        return f

    def run_cleanup(self, dry):
        self.ns['dry'] = dry
        with contextlib.redirect_stdout(self.output), patch('pwd.getpwnam') as user:
            user.return_value.pw_uid = os.getuid()
            self.ns['outputs'](str(self.root / 'tmp'), str(self.root))

    def test_preview_age_nested_mount_and_links(self):
        removable = self.old('files/old.txt')
        keep = [self.old(p) for p in ['a.part', 'a.lock', 'a.crdownload', 'p/.keep',
                                      'p/preserve', 'nested/child', 'shared']]
        os.link(keep[-1], self.base / 'hard')
        (self.base / 'current').write_text('recent')
        (self.base / 'outside').symlink_to(self.root, target_is_directory=True)
        self.ns['mounts'] = lambda: {'/': True, str(self.base / 'nested'): False}
        self.run_cleanup(True)
        self.assertTrue(removable.exists())
        self.assertIn('1 file(s)', self.output.getvalue())
        self.run_cleanup(False)
        self.assertFalse(removable.exists())
        for path in [*keep, self.base / 'current', self.base / 'hard', self.base / 'outside']:
            self.assertTrue(path.exists(), path.name)
        self.run_cleanup(False)
        self.assertIn('0 file(s)', self.output.getvalue())

    def test_rejects_symlink_as_private_tmp_ancestor(self):
        dest = self.root / 'unrelated'
        f = dest / 'tmp/playwright-mcp/keep'
        f.parent.mkdir(parents=True)
        f.touch()
        os.utime(f, (100, 100))
        (self.root / 'systemd-private-deadbeef-playwright-mcp.service-hello').symlink_to(dest)
        self.run_cleanup(False)
        self.assertTrue(f.exists())

    def test_gateway_failure_is_visible_and_does_not_skip_outputs(self):
        result = []
        def error():
            raise RuntimeError('sensitive fixture')
        errors = io.StringIO()
        with contextlib.redirect_stderr(errors), self.assertRaises(SystemExit) as exit_code:
            exec('failed = False\n' + SOURCE.split('\nfailed = False\n', 1)[1],
                 dict(self.ns, gateway=error, outputs=lambda: result.append(True)))
        self.assertEqual(exit_code.exception.code, 1)
        self.assertEqual([True], result)
        self.assertNotIn('sensitive fixture', errors.getvalue())
