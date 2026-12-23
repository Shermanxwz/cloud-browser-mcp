#!/usr/bin/env bash
# Install and enable the rootless sandboxed Playwright MCP backend on a remote browser node.
set -Eeuo pipefail

INSTALL_DIR="${INSTALL_DIR:-/opt/playwright-mcp}"
OUTPUT_DIR="${OUTPUT_DIR:-/var/tmp/playwright-mcp}"
SERVICE_USER="${SERVICE_USER:-playwrightmcp}"
PORT="${PORT:-18920}"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd -- "$SCRIPT_DIR/../.." && pwd)"
node -e 'if (Number(process.versions.node.split(".")[0]) < 20) process.exit(1)' || { echo "Node.js >=20 is required by the locked browser package" >&2; exit 1; }

if ! id -u "$SERVICE_USER" >/dev/null 2>&1; then
    useradd --system --no-create-home --home-dir "$OUTPUT_DIR" --shell /usr/sbin/nologin "$SERVICE_USER"
fi

mkdir -p "$INSTALL_DIR" "$INSTALL_DIR/browsers" "$OUTPUT_DIR"

# Preserve the reviewed dependency graph; never resolve @latest during deployment.
for manifest in package.json package-lock.json; do
    if [[ "$REPO_DIR/$manifest" != "$INSTALL_DIR/$manifest" ]]; then
        install -m 0644 "$REPO_DIR/$manifest" "$INSTALL_DIR/$manifest"
    fi
done
cd "$INSTALL_DIR"
npm ci --omit=dev

export PLAYWRIGHT_BROWSERS_PATH="$INSTALL_DIR/browsers"
./node_modules/playwright-core/cli.js install chromium --with-deps

# Code and browsers remain root-owned and read-only to the unprivileged service user.
chown -R root:"$SERVICE_USER" "$INSTALL_DIR"
chmod -R u+rwX,g+rX,g-w,o-rwx "$INSTALL_DIR"
if [[ -d "$INSTALL_DIR/.git" ]]; then
    chmod -R g-rwx,o-rwx "$INSTALL_DIR/.git"
fi
chown -R "$SERVICE_USER":"$SERVICE_USER" "$OUTPUT_DIR"
chmod 0700 "$OUTPUT_DIR"

# On Ubuntu 24.04+ with apparmor_restrict_unprivileged_userns=1, grant userns to bundled Chromium.
if [[ -d /etc/apparmor.d ]] && command -v apparmor_parser >/dev/null 2>&1; then
    python3 - "$SCRIPT_DIR/apparmor-playwright-chromium" "$INSTALL_DIR" <<'PY'
import pathlib, sys
template, install_dir = sys.argv[1:]
if any(c in install_dir for c in '\n\r\x00'):
    raise SystemExit('Invalid install_dir')
profile = pathlib.Path(template).read_text().replace('/opt/playwright-mcp', install_dir)
pathlib.Path('/etc/apparmor.d/playwright-chromium').write_text(profile)
PY
    apparmor_parser -r /etc/apparmor.d/playwright-chromium
fi

# Render the committed unit rather than maintaining a second drifting definition.
python3 - "$SCRIPT_DIR/playwright-mcp.service" "$INSTALL_DIR" "$OUTPUT_DIR" "$PORT" "$SERVICE_USER" <<'PY'
import pathlib, re, sys
template, install_dir, output_dir, port, service_user = sys.argv[1:]
if any(any(c in value for c in '\n\r\x00') for value in (install_dir, output_dir, port, service_user)):
    raise SystemExit('Invalid service parameter')
if not port.isdigit() or not 1 <= int(port) <= 65535:
    raise SystemExit('Invalid port')
if not re.fullmatch(r'[a-z_][a-z0-9_-]{0,30}', service_user):
    raise SystemExit('Invalid service_user')
unit = pathlib.Path(template).read_text()
unit = (unit
        .replace('/opt/playwright-mcp', install_dir)
        .replace('/var/tmp/playwright-mcp', output_dir)
        .replace('--port 18920', '--port ' + port)
        .replace('User=playwrightmcp', 'User=' + service_user)
        .replace('Group=playwrightmcp', 'Group=' + service_user))
pathlib.Path('/etc/systemd/system/playwright-mcp.service').write_text(unit)
PY

systemctl daemon-reload
systemctl enable --now playwright-mcp.service
printf 'Playwright MCP active on 127.0.0.1:%s (user=%s, sandbox=enabled)\n' "$PORT" "$SERVICE_USER"
