#!/usr/bin/env bash
set -euo pipefail
mkdir -p /config/chrome-profile /config/Downloads
chown -R 1000:1000 /config/chrome-profile /config/Downloads 2>/dev/null || true
rm -f /config/chrome-profile/Singleton* /config/.config/google-chrome/Singleton* 2>/dev/null || true
if ! pgrep -f "/opt/cdp_forward.py" >/dev/null 2>&1; then
  nohup /lsiopy/bin/python3 /opt/cdp_forward.py >/tmp/cdp-forward.log 2>&1 </dev/null &
fi
