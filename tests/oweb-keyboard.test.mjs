// Exercise the actual outer dialog and the actual cross-origin Cloud Chrome
// shell. Only the stream, remote API and phone keyboard geometry are fakes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { renderShellHtml, renderLoginHtml, renderSelkiesShellInjection } from '../cloud-browser/ui.mjs';

const assets = new URL('./fixtures/viewer/', import.meta.url);
const parent = 'https://oweb.test';
const viewer = 'https://viewer.test';
const wrapper = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>*{box-sizing:border-box}:root{--panel:white;--text:#202322;--muted:#747870;--line:#dedfd9;--soft:#efefed;font:14px system-ui}</style>
  <link rel="stylesheet" href="/companion-review.css">
  <script type="module">
    import { openCompanionReview } from '/companion-review.js';
    const provider = ['?muse', '?dots', '?gemini'].includes(location.search) ? location.search.slice(1) : '';
    const run = provider ? {} : {currentViewer:true, viewerHref:'https://viewer.test/'};
    openCompanionReview(provider || null, run, s => s);
  </script>`;
// Simulate the rendering endpoint without ever connecting to a desktop.
// Use the shipped resize filter; keep the two directions observable.
const probe = `<script>
  window.wire = [];
  window.commands = [];
  window.WebSocket = class extends EventTarget {
    send(message) { window.wire.push(message); }
  };
</script>
${renderSelkiesShellInjection()}
<script>
  window.webrtcInput = {};
  const socket = new WebSocket();
  socket.send('SETTINGS,' + JSON.stringify({ initialClientWidth:innerWidth, initialClientHeight:innerHeight }));
  socket.send('r,' + innerWidth + 'x' + innerHeight);
  addEventListener('message', e => {
    if (e.source !== parent || !['resetResolutionToWindow', 'setUseCssScaling'].includes(e.data?.type)) return;
    window.commands.push(e.data);
    if (e.data.type === 'resetResolutionToWindow') socket.send('r,' + innerWidth + 'x' + innerHeight);
  });
</script>`;
const stream = `<!doctype html>${probe}<style>
  body{margin:0;font:16px system-ui;background:#f6f7f8;color:#15191b}
  header{padding:14px;background:#def0db}
  main{position:fixed;bottom:104px;left:14px;right:14px;background:#e8e9ec;padding:14px;border-radius:22px}
  input{position:fixed;bottom:24px;height:52px;left:12px;right:12px;width:calc(100% - 24px);
    box-sizing:border-box;border:1px solid #ddd;background:white;border-radius:26px;padding:0 16px;font:inherit}
  </style><header>Cloud Browser</header><main>隔离测试画面 · 键盘弹出后，输入框仍可见。</main>
  <input placeholder="输入消息…" value="输入框测试 |">`;

async function setViewport(page, height, offsetTop = 0, scale = 1) {
  await page.evaluate(values => {
    for (const [name, value] of Object.entries(values)) {
      if (value === null) delete visualViewport[name];
      else Object.defineProperty(visualViewport, name, { configurable: true, value });
    }
    visualViewport.dispatchEvent(new Event('resize'));
    visualViewport.dispatchEvent(new Event('scroll'));
  }, { height, offsetTop, scale });
}

async function geometry(page, shell, embedded) {
  const outer = embedded ? await page.locator('.review-frame').boundingBox() : { y: 0 };
  const inner = await shell.evaluate(() => {
    const stream = document.querySelector('#streamFrame');
    const box = stream.getBoundingClientRect();
    const target = stream.contentDocument.querySelector('input').getBoundingClientRect();
    return { shift: -box.top || 0, target: box.top + target.bottom, height: innerHeight, focus: document.activeElement.id };
  });
  return { ...inner, bottom: outer.y + inner.target };
}

async function until(check) {
  const start = Date.now();
  for (;;) {
    try { await check(); return; } catch (err) {
      if (Date.now() - start > 2500) throw err;
      await new Promise(resolve => setTimeout(resolve, 40));
    }
  }
}

test('OWeb and standalone viewer keyboard', { timeout: 60000 }, async t => {
  const browser = await chromium.launch({ executablePath: process.env.CWEB_CHROMIUM_PATH || undefined, args: ['--no-sandbox'] });
  t.after(() => browser.close());
  for (const [name, width, height, visible] of [
    ['muse', 390, 844, 485], ['dots', 320, 630, 351], ['gemini', 844, 390, 209],
    ['', 412, 915, 500], ['standalone', 390, 844, 485],
    ['login', 390, 844, 371], ['login', 844, 390, 208],
    ['solo-desktop', 1380, 900], ['shared-desktop', 1240, 880],
  ]) await t.test((name || 'toolbar') + ' ' + width, async t => {
    const embedded = name !== 'standalone';
    const touch = !name.endsWith('desktop');
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch,
      serviceWorkers: 'block', locale: 'zh-CN' });
    t.after(() => ctx.close());
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    await ctx.route('**/*', async route => {
      const u = new URL(route.request().url());
      const html = body => route.fulfill({ contentType: 'text/html; charset=utf-8', body });
      if (u.origin === parent) {
        if (u.pathname === '/') return html(wrapper);
        if (/^\/companion-review\.(js|css)$/.test(u.pathname)) {
          return route.fulfill({ contentType: u.pathname.endsWith('js') ? 'text/javascript' : 'text/css',
            body: readFileSync(new URL(u.pathname.slice(1), assets)) });
        }
        if (u.pathname.startsWith('/api/cloud-browser/')) {
          return route.fulfill({ json: { ok: true, mode: 'activated', enabled: true, url: viewer } });
        }
      }
      if (u.origin === viewer) {
        if (u.searchParams.has('raw')) {
          requests.push(u.searchParams.get('cb_resize'));
          if (name === 'standalone' && requests.length === 2) await new Promise(resolve => setTimeout(resolve, 2550));
          return html(stream);
        }
        if (u.pathname === '/') return html(name === 'login' ? renderLoginHtml() : renderShellHtml());
        if (u.pathname.startsWith('/_cb/api/')) {
          return route.fulfill({ json: { ok: true, running: true, activeViewers: name === 'shared-desktop' ? 2 : 1, editables: [] } });
        }
      }
      return route.abort();
    });
    if (name === 'muse') await page.addInitScript(() => {
      if (window !== window.top) return;
      const keyboard = new EventTarget();
      keyboard.boundingRect = new DOMRect();
      Object.defineProperty(navigator, 'virtualKeyboard', { configurable: true, value: keyboard });
    });
    await page.goto(embedded ? parent + '/?' + name : viewer);
    const view = embedded ? await (await page.locator('.review-frame').elementHandle()).contentFrame() : page.mainFrame();
    if (name === 'login') {
      const input = view.locator('#pw');
      await input.focus();
      await setViewport(page, visible);
      await until(async () => {
        const box = await input.boundingBox();
        assert.ok(box.y > 49 && box.y + box.height <= visible - 6, JSON.stringify(box));
      });
      await setViewport(page, null);
      await page.locator('dialog.companion-review[open]:not([data-review-keyboard])').waitFor();
      assert.equal(requests.length, 0);
      assert.deepEqual(errors, []);
      return;
    }
    await view.locator('#takeoverPillBtn').waitFor();
    await view.waitForFunction(() => {
      const f = document.querySelector('#streamFrame').contentWindow;
      return f.location.hash === '#shared' && f.wire?.length;
    });
    const trace = () => view.evaluate(() => {
      const client = document.querySelector('#streamFrame').contentWindow;
      return { wire: client.wire, commands: client.commands, allowed: client.enable_resize,
        width: client.innerWidth, height: client.innerHeight };
    });
    const passive = await trace();
    assert.deepEqual(passive.wire, ['SETTINGS,{}']);
    assert.equal(passive.allowed, false);
    if (name === 'dots' || name === 'shared-desktop') {
      await view.locator('#dockFab').click();
      await view.locator('#toggleLockBtn').click();
    } else {
      await view.locator('#takeoverPillBtn').click();
    }
    await view.waitForFunction(() => {
      const f = document.querySelector('#streamFrame').contentWindow;
      return !f.location.hash && f.commands?.some(event => event.type === 'resetResolutionToWindow');
    });
    const fitted = await trace();
    assert.deepEqual(requests, ['0', '1']);
    if (touch) {
      // A high-DPI touch display must wait for CSS scaling before it can
      // request a desktop. The unscaled settings and early resize are filtered.
      assert.equal(fitted.wire[0], 'SETTINGS,{}');
      assert.equal(fitted.wire.length, 2);
    } else {
      assert.deepEqual(JSON.parse(fitted.wire[0].slice(9)), { initialClientWidth: fitted.width, initialClientHeight: fitted.height });
    }
    assert.equal(fitted.wire.at(-1), 'r,' + fitted.width + 'x' + fitted.height);
    assert.equal(fitted.commands.filter(m => m.type === 'resetResolutionToWindow').length, 1);
    if (touch) assert.deepEqual(fitted.commands[0], { type: 'setUseCssScaling', value: true, persist: false });
    if (!touch || name === 'standalone') {
      await view.waitForFunction(() => oneShotResizeTimer === null || !currentAllowRemoteResize, null, { timeout: 4400 });
      const solo = name === 'solo-desktop';
      assert.equal((await trace()).allowed, solo);
      await view.evaluate(() => {
        const win = document.querySelector('#streamFrame').contentWindow;
        new win.WebSocket().send('r,100x200');
      });
      assert.equal((await trace()).wire.includes('r,100x200'), solo);
      if (!touch) {
        await view.locator('#dockFab').click();
        await view.locator('#toggleLockBtn').click();
        await view.waitForFunction(() => {
          const f = document.querySelector('#streamFrame').contentWindow;
          return f.location.hash === '#shared' && f.wire?.length;
        });
        assert.deepEqual((await trace()).wire, ['SETTINGS,{}']);
        assert.deepEqual(requests, ['0', '1', '0']);
        assert.deepEqual(errors, []);
        return;
      }
    }
    await view.evaluate(() => openDirectKeyboard({ y: innerHeight - 76, h: 52 }));
    const initial = await geometry(page, view, embedded);
    assert.ok(initial.bottom > visible, 'the keyboard must cover the initial target');
    const count = requests.length;
    await setViewport(page, visible);
    const checkVisible = async limit => {
      const result = await geometry(page, view, embedded);
      assert.equal(result.focus, 'liveImeSink');
      assert.equal(result.height, initial.height);
      assert.ok(result.shift > 0 && Math.abs(result.bottom - (limit - 24)) < 1, JSON.stringify(result));
    };
    await until(() => checkVisible(visible));
    t.diagnostic(JSON.stringify({ visible, before: initial.bottom, after: (await geometry(page, view, embedded)).bottom }));
    if (embedded) {
      if (process.env.OWEB_TEST_OUTPUT && name === 'muse') {
        await page.screenshot({ path: process.env.OWEB_TEST_OUTPUT + '/muse-keyboard-390.png', clip: { x: 0, y: 0, width, height: visible } });
      }
      await setViewport(page, visible - 27, 12);
      await until(() => checkVisible(visible - 15));
      await view.evaluate(() => openDirectKeyboard({ omnibox: true }));
      await until(async () => assert.equal((await geometry(page, view, true)).shift, 0));
      await view.evaluate(() => openDirectKeyboard({ y: innerHeight - 76, h: 52 }));
      await until(() => checkVisible(visible - 15));
    }
    await setViewport(page, null);
    await until(async () => assert.equal((await geometry(page, view, embedded)).bottom, initial.bottom));
    if (embedded) {
      await page.locator('dialog.companion-review[open]:not([data-review-keyboard])').waitFor();
      if (name === 'muse') {
        // Some WebViews report an overlay without shrinking visualViewport.
        await page.evaluate(limit => {
          const keyboard = navigator.virtualKeyboard;
          keyboard.boundingRect = new DOMRect(0, limit, innerWidth, innerHeight - limit);
          keyboard.dispatchEvent(new Event('geometrychange'));
        }, visible);
        await until(() => checkVisible(visible));
        await page.evaluate(() => {
          navigator.virtualKeyboard.boundingRect = new DOMRect();
          navigator.virtualKeyboard.dispatchEvent(new Event('geometrychange'));
        });
        await page.locator('dialog.companion-review[open]:not([data-review-keyboard])').waitFor();
      }
      if (name === 'muse' || name === 'gemini') {
        await view.evaluate(() => { closeDirectKeyboard(); togglePanel(true); });
        const input = view.locator('#typeInput');
        await input.focus();
        await setViewport(page, visible);
        await until(async () => {
          const box = await input.boundingBox();
          assert.ok(box.y >= 49 && box.y + box.height <= visible - 6, JSON.stringify(box));
          const panel = await view.locator('#dockPanel').boundingBox();
          assert.ok(panel.y >= 49 && panel.y + panel.height <= visible, JSON.stringify(panel));
        });
        await setViewport(page, null);
        await page.locator('dialog.companion-review[open]:not([data-review-keyboard])').waitFor();
        await view.evaluate(() => togglePanel(false));
      }
      await setViewport(page, visible, 0, 2);
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      assert.equal(await page.locator('[data-review-keyboard]').count(), 0);
      await setViewport(page, null);
      if (name === 'dots') {
        await setViewport(page, visible);
        await until(() => checkVisible(visible));
        await page.setViewportSize({ width: height, height: width });
        await setViewport(page, 164);
        await view.waitForFunction(() => innerWidth === 630 && innerHeight < 300);
        await view.evaluate(() => openDirectKeyboard({ y: innerHeight - 76, h: 52 }));
        await until(async () => {
          const { bottom } = await geometry(page, view, true);
          assert.ok(Math.abs(bottom - 140) < 1, String(bottom));
        });
        await setViewport(page, null);
        await page.locator('dialog.companion-review[open]:not([data-review-keyboard])').waitFor();
      }
      await page.locator('.review-close').click();
      await page.locator('.review-frame').waitFor({ state: 'detached' });
      assert.ok(view.isDetached());
    }
    assert.equal(requests.length, count);
    assert.deepEqual(requests, ['0', '1']);
    assert.deepEqual(errors, []);
  });

  await t.test('high-DPR mobile takeover pins 96 DPI and blocks serverSettings bounce-back', async t => {
    const ctx = await browser.newContext({
      viewport: { width: 392, height: 828 },
      deviceScaleFactor: 2.75,
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
      locale: 'zh-CN',
    });
    t.after(() => ctx.close());
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    const hidpiStream = `<!doctype html><script>
      window.wire = [];
      window.cssRevertSeen = 0;
      window.WebSocket = class extends EventTarget {
        constructor() { super(); this.readyState = 1; }
        send(message) { window.wire.push(message); }
      };
    </script>${renderSelkiesShellInjection()}<script>
      window.webrtcInput = {};
      const socket = new WebSocket();
      socket.send('SETTINGS,' + JSON.stringify({
        initialClientWidth: Math.round(innerWidth * 2.75),
        initialClientHeight: Math.round(innerHeight * 2.75),
        scaling_dpi: 264,
        displayScale: 2.75,
        useCssScaling: false,
      }));
      addEventListener('message', e => {
        if (e.data?.type === 'setUseCssScaling' && e.data.value === false) window.cssRevertSeen++;
        if (e.data?.type === 'setUseCssScaling' && e.data.value === true) {
          // Simulate Selkies serverSettings immediately trying to revert CSS scaling & send 264 DPI
          window.postMessage({ type: 'setUseCssScaling', value: false }, location.origin);
          window.postMessage({ type: 'serverSettings', payload: { scaling_dpi: { value: 264 } } }, location.origin);
          socket.send('SETTINGS,' + JSON.stringify({ scaling_dpi: 264, displayScale: 2.75, useCssScaling: false }));
          socket.send('s,264');
        }
        if (e.data?.type === 'resetResolutionToWindow') {
          socket.send('r,' + Math.round(innerWidth * 2.75) + 'x' + Math.round(innerHeight * 2.75));
        }
      });
    </script><body>ok</body>`;
    await ctx.route('**/*', async route => {
      const u = new URL(route.request().url());
      if (u.origin === viewer) {
        if (u.searchParams.has('raw')) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: hidpiStream });
        if (u.pathname === '/') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: renderShellHtml() });
        if (u.pathname.startsWith('/_cb/api/')) return route.fulfill({ json: { ok: true, running: true, activeViewers: 1 } });
      }
      return route.abort();
    });
    await page.goto(viewer);
    await page.locator('#takeoverPillBtn').click();
    await page.waitForFunction(() => {
      const f = document.querySelector('#streamFrame')?.contentWindow;
      return f && !f.location.hash && f.wire?.some(m => m.startsWith('r,'));
    });
    const result = await page.evaluate(() => {
      const f = document.querySelector('#streamFrame').contentWindow;
      return { wire: f.wire, cssRevertSeen: f.cssRevertSeen, w: f.innerWidth, h: f.innerHeight };
    });
    assert.equal(result.cssRevertSeen, 0);
    assert.equal(result.wire[0], 'SETTINGS,{}');
    const settingsFrames = result.wire.filter(m => m.startsWith('SETTINGS,')).slice(1).map(m => JSON.parse(m.slice(9)));
    assert.ok(settingsFrames.length >= 1);
    for (const cfg of settingsFrames) {
      assert.equal(cfg.scaling_dpi, 96);
      assert.equal(cfg.displayScale, 1);
      assert.equal(cfg.useCssScaling, true);
    }
    assert.ok(result.wire.includes('s,96'));
    assert.ok(!result.wire.includes('s,264'));
    assert.ok(result.wire.includes('r,' + (result.w - (result.w % 2)) + 'x' + (result.h - (result.h % 2))));
  });
});
