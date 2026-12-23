import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class CloudBrowserStackTests(unittest.TestCase):
    def test_cloud_browser_js_syntax(self):
        for rel in ('cloud-browser/gateway.mjs', 'cloud-browser/ui.mjs', 'cloud-browser/maintenance.mjs'):
            res = subprocess.run(['node', '--check', str(ROOT / rel)], capture_output=True, text=True)
            self.assertEqual(res.returncode, 0, msg=f'{rel} syntax error: {res.stderr}')

    def test_cdp_service_is_unprivileged_and_loopback_only(self):
        unit = (ROOT / 'deploy' / 'cloud-browser' / 'playwright-mcp-cdp.service').read_text()
        self.assertIn('User=playwrightmcp', unit)
        self.assertNotIn('User=root', unit)
        self.assertIn('--host 127.0.0.1 --port 18920', unit)
        self.assertIn('--cdp-endpoint http://127.0.0.1:19222', unit)
        self.assertIn('--shared-browser-context', unit)

    def test_container_script_binds_loopback_and_enables_watchdog(self):
        script = (ROOT / 'cloud-browser' / 'ensure-container.sh').read_text()
        self.assertIn('127.0.0.1:19224:3000', script)
        self.assertIn('127.0.0.1:19223:19223', script)
        self.assertIn('RESTART_APP=true', script)
        self.assertIn('log-cleanup.keep=true', script)

    def test_no_hardcoded_secrets_or_personal_endpoints_in_cloud_browser(self):
        gw = (ROOT / 'cloud-browser' / 'gateway.mjs').read_text(encoding='utf-8')
        self.assertIn("process.env.CB_PUBLIC_HOST || 'browser.example.com'", gw)
        env_ex = (ROOT / 'deploy' / 'cloud-browser' / 'env.example').read_text(encoding='utf-8')
        self.assertIn('<replace-with-scrypt-hex>', env_ex)
        self.assertIn('<replace-with-random-hex>', env_ex)
        self.assertFalse((ROOT / 'cloud-browser' / '.credentials').exists())
        self.assertFalse((ROOT / 'cloud-browser' / 'env').exists())
        self.assertFalse((ROOT / 'cloud-browser' / 'config').exists())

    def test_unified_ui_lock_media_and_file_transfer_contract(self):
        script = r"""
import { renderShellHtml, renderSelkiesShellInjection } from './cloud-browser/ui.mjs';
const html = renderShellHtml({ idleMinutes: 30 });
const inj = renderSelkiesShellInjection();
const shellScript = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const injScript = inj.match(/<script id="cbShellBoot">([\s\S]*?)<\/script>/)[1];
new Function(shellScript);
new Function(injScript);
for (const mustHave of [
  'id="lockShield"',
  'id="lockPill"',
  'id="takeoverPillBtn"',
  'id="toggleLockBtn"',
  'id="fitScreenBtn"',
  'id="audioToggleBtn"',
  'id="micToggleBtn"',
  'id="camToggleBtn"',
  'id="uploadFileBtn"',
  'id="toggleFilesBtn"',
  'id="fullscreenBtn"',
  'id="sleepBtn"',
  'id="logoutBtn"',
  'id="panelKeyboardBtn"',
  'id="panelBackdrop"',
  'id="panelCloseBtn"',
  'microphone; camera',
  'let screenLocked = true;',
  '#shared',
]) {
  if (!html.includes(mustHave)) throw new Error('missing in shellHtml: ' + mustHave);
}
for (const mustRemove of ['reloadStreamBtn', 'refreshTabsBtn', 'urlForm', 'mobileBar', 'mBackBtn', '纯净全屏', '重载画面']) {
  if (html.includes(mustRemove)) throw new Error('stale UI element still present: ' + mustRemove);
}
for (const mustInj of [
  '.sidebar, .toggle-handle, .player-gamepad-button, .virtual-keyboard-button, #touch-gamepad-host',
  '__cbAllowRemoteResize',
  '__cbRefitLocalCanvas',
  '__cbSetLocalAudioMuted',
  'gamepadControl',
  'cbMediaStatus',
  'cbStreamDims',
]) {
  if (!inj.includes(mustInj)) throw new Error('missing in injection: ' + mustInj);
}
console.log('UI_CONTRACT_OK');
"""
        res = subprocess.run(['node', '--input-type=module', '-e', script], cwd=str(ROOT), capture_output=True, text=True)
        self.assertEqual(res.returncode, 0, msg=f'UI contract failed: {res.stderr}\n{res.stdout}')
        self.assertIn('UI_CONTRACT_OK', res.stdout)

    def test_gateway_exposes_file_transfer_and_shell_injection_safely(self):
        gw = (ROOT / 'cloud-browser' / 'gateway.mjs').read_text(encoding='utf-8')
        for marker in (
            "/_cb/api/files'",
            "/_cb/api/files/upload'",
            "/_cb/api/files/download'",
            "/_cb/api/files/delete'",
            "url.searchParams.get('cb_shell') === '1'",
            "renderSelkiesShellInjection()",
            "MAX_UPLOAD_BYTES",
            "sanitizeUploadFileName",
            "resolveSafeExistingFile",
        ):
            self.assertIn(marker, gw)
