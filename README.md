# cloud-browser-mcp

[简体中文](README.zh-CN.md) · [Deployment templates](deploy/cloud-browser) · [OAuth gateway](deploy/gateway)

Give a human and an MCP client the **same persistent Chrome tab**. An agent can
navigate with Playwright, inspect a page with Chrome DevTools, then wait while
the operator signs in from a phone. Unlock the live viewer, finish the interaction,
lock it again and continue in place. Cookies, tabs, bookmarks and site storage
stay in the mounted Chrome profile across sleep cycles.

**0 MB idle browser memory** means Docker has stopped the Chrome container.
The small gateways remain available. The default idle window is 30 minutes
without viewers or active CDP traffic. Opening the viewer or using a browser
tool wakes Chrome on demand, typically in about **3–6 seconds** on a warm host.
Image pulls, disk speed and profile size affect that time. Listing tools alone
does not require a running browser.

```text
MCP client ── protected HTTPS ── gateway.py ── unified-mcp.mjs :18920/mcp
                                                ├─ browser_*   Playwright
                                                └─ devtools_*  Chrome DevTools
                                                         │
                                              loopback CDP :19222
                                                         │
Human ── HTTPS viewer ── gateway.mjs :18925 ── Chrome + Selkies
                                                └─ persistent /config volume
```

## Verify locally

Use Node.js 24 and Python 3.12. The tests use temporary profiles, a stub
container CLI and an isolated Chromium process. All keyboard and viewer fixtures
are included in this checkout.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm ci --ignore-scripts
npx playwright install --with-deps chromium
node --test
.venv/bin/python -m unittest discover -s tests -v
```

## Deploy on a Linux host

1. Install Docker and copy [cloud-browser](cloud-browser) to `/opt/cloud-browser`.
   Review the image and mounted paths in `ensure-container.sh`. Copy
   [env.example](deploy/cloud-browser/env.example) to `/opt/cloud-browser/env`
   as a root-only file. Set the viewer host, password salt and hash, session secret
   and a separate internal token. Generate new values for each installation.
2. Place the locked npm project and `unified-mcp.mjs` in `/opt/playwright-mcp`.
   Install with `npm ci --ignore-scripts`. Create an unprivileged `playwrightmcp`
   system account and grant it access to its output directory. The
   [two systemd units](deploy/cloud-browser) describe the service boundary.
   Use `playwright-mcp.service` as the installed name of the CDP unit.
3. Route `https://browser.example.com` through the [viewer proxy](deploy/cloud-browser/nginx-cloud-browser.conf.example).
   The default watch-only mode avoids competing clicks and resizes. The control
   panel supports keyboard input, media controls and file transfers. Select
   **Take Over** only when ready to interact.
4. Use `http://127.0.0.1:18920/mcp` locally. For remote clients, install
   `gateway.py` with a virtual environment in `/opt/playwright-mcp-gateway/.venv`.
   Adapt [config.example.json](deploy/gateway/config.example.json) to your
   issuer, audience, scopes, allowed subjects and relay. The gateway advertises
   resource metadata and validates bearer tokens through introspection.
   The optional Keycloak provisioning script assumes a matching realm.
5. Keep raw CDP, the wake proxy and internal administration on loopback.
   Check `/internal/status` with the internal token before and after a viewer
   session. The separate [headless template](deploy/remote-browser) is for
   deployments that do not need a viewer.

Use `browser_*` tools to navigate and interact. Start DevTools work with
`devtools_list_pages` to get the correct page ID. DevTools starts lazily,
and a backend failure leaves Playwright available. Both backends can access
the same signed-in session, so grant access only to trusted clients.

## Maintenance and integrations

[Auto-Cleaner](https://github.com/Shermanxwz/Auto-Cleaner) can run the
[optional cache plugin](deploy/cloud-browser/cloud-browser-cache.sh). Preview
with `--dry-run`. Browser cache removal waits for sleep and preserves profile
databases. Download retention is separate, so move long-lived work to a
project directory. [agent-web](https://github.com/Shermanxwz/agent-web) embeds
the viewer, and [google-flow-mcp](https://github.com/Shermanxwz/google-flow-mcp)
can use the same loopback wake endpoint.

MIT · [License](LICENSE)
