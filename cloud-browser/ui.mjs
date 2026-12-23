// Flagship minimal PWA login page, obsidian-glass Control Center Selkies shell (default watch-only lock,
// multi-device resolution guard, integrated media tiles & file transfer), and near-native mobile touch engine.

const SVG_ICONS = {
  lock: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>',
  unlock: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7"/></svg>',
  hand: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-5.9-2.4L3.3 16.5a2 2 0 0 1 2.9-2.7L8 15.5"/></svg>',
  sliders: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2.2" fill="currentColor" stroke="none"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2.2" fill="currentColor" stroke="none"/></svg>',
  fit: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9"/><path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9"/><path d="M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15"/><path d="M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/><rect x="8.5" y="8.5" width="7" height="7" rx="1.2"/></svg>',
  volumeOn: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2.5 9 2.5 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.5a9.2 9.2 0 0 1 0 13"/></svg>',
  volumeOff: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2.5 9 2.5 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>',
  micOn: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 10.5a7 7 0 0 0 14 0"/><line x1="12" y1="17.5" x2="12" y2="21.5"/><line x1="8.5" y1="21.5" x2="15.5" y2="21.5"/></svg>',
  micOff: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="3" x2="21" y2="21"/><path d="M9 9v1.5a3 3 0 0 0 5.1 2.1"/><path d="M15 9.5V5.5a3 3 0 0 0-5.8-1"/><path d="M5 10.5a7 7 0 0 0 11.4 5.4"/><line x1="12" y1="17.5" x2="12" y2="21.5"/><line x1="8.5" y1="21.5" x2="15.5" y2="21.5"/></svg>',
  camOn: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="13.5" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3z"/></svg>',
  camOff: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="3" x2="21" y2="21"/><path d="M10.5 6H13.5A2.5 2.5 0 0 1 16 8.5v2"/><path d="M16 16a2.5 2.5 0 0 1-2.5 2H5a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 5 6h1"/><path d="m16 10.5 5-3v9l-2.5-1.5"/></svg>',
  upload: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M4 16.5v1.8A2.2 2.2 0 0 0 6.2 20.5h11.6a2.2 2.2 0 0 0 2.2-2.2v-1.8"/></svg>',
  download: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12"/><path d="m7.5 11.5 4.5 4.5 4.5-4.5"/><path d="M4 16.5v1.8A2.2 2.2 0 0 0 6.2 20.5h11.6a2.2 2.2 0 0 0 2.2-2.2v-1.8"/></svg>',
  clipboard: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="3.5" rx="1"/><path d="M15.5 4.5H17a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h1.5"/></svg>',
  send: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
  keyboard: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M6.5 9.5h.01M10 9.5h.01M13.5 9.5h.01M17 9.5h.01M6.5 13h.01M10 13h.01M13.5 13h.01M17 13h.01M8 16h8"/></svg>',
  touch: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 11.5V5.5a1.8 1.8 0 0 1 3.6 0v5.5"/><path d="M15.6 10.2a1.8 1.8 0 0 1 3.4.8v3.6a6.4 6.4 0 0 1-6.4 6.4h-1.2a5.5 5.5 0 0 1-4.5-2.4l-2.4-3.5a1.8 1.8 0 0 1 2.8-2.2l1.1 1.1"/><path d="M12 11.5V9.5"/></svg>',
  drag: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 4 6.2 15.2 2.4-5.4 5.4-2.4L5 4z"/></svg>',
  expand: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3.5H5.5a2 2 0 0 0-2 2V8"/><path d="M16 3.5h2.5a2 2 0 0 1 2 2V8"/><path d="M20.5 16v2.5a2 2 0 0 1-2 2H16"/><path d="M8 20.5H5.5a2 2 0 0 1-2-2V16"/></svg>',
  compress: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8H6a2 2 0 0 0 2-2V3.5"/><path d="M20.5 8H18a2 2 0 0 1-2-2V3.5"/><path d="M16 20.5V18a2 2 0 0 1 2-2h2.5"/><path d="M8 20.5V18a2 2 0 0 0-2-2H3.5"/></svg>',
  moon: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>',
  logout: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5.5A2 2 0 0 1 3.5 19V5a2 2 0 0 1 2-2H9"/><polyline points="15 17 20 12 15 7"/><line x1="20" y1="12" x2="9" y2="12"/></svg>',
  close: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  file: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2.5H6.5A2 2 0 0 0 4.5 4.5v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><polyline points="14 2.5 14 8 19.5 8"/></svg>',
  globe: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13 13 0 0 1 0 18"/><path d="M12 3a13 13 0 0 0 0 18"/></svg>',
};

export function renderIconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#222520"/>
      <stop offset="100%" stop-color="#141613"/>
    </linearGradient>
  </defs>
  <rect width="128" height="128" rx="30" fill="url(#g)"/>
  <rect x="2" y="2" width="124" height="124" rx="28" fill="none" stroke="rgba(238,239,233,0.14)" stroke-width="2"/>
  <circle cx="64" cy="64" r="34" fill="none" stroke="#eeefe9" stroke-width="5.5"/>
  <ellipse cx="64" cy="64" rx="16.5" ry="34" fill="none" stroke="#eeefe9" stroke-width="4" opacity=".82"/>
  <path d="M31 64h66M38 46h52M38 82h52" fill="none" stroke="#9ea497" stroke-width="3.6" stroke-linecap="round" opacity=".88"/>
  <circle cx="92" cy="36" r="8" fill="#63bd91" stroke="#181a17" stroke-width="3"/>
</svg>`;
}

export function renderManifest() {
  return JSON.stringify({
    name: 'Cloud Browser',
    short_name: '云端浏览器',
    description: '人机协同云端 Google Chrome（Selkies + 旁观防干扰 + 接管控制）',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#111310',
    theme_color: '#181a17',
    icons: [
      {
        src: '/_cb/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
    ],
  }, null, 2);
}

// Only the parent of a cross-origin iframe can see the phone keyboard.
// An embedded viewer only needs its local visible edge. Observing the fixed
// root instead of the moving stream keeps the measurement independent of
// panning. No cross-window messages or access to the parent's DOM.
const embeddedViewport = `
function observeEmbeddedViewport(onChange) {
  if (window === window.top || typeof IntersectionObserver !== 'function') return;
  const root = document.documentElement;
  root.style.height = '100dvh';
  const observer = new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    const height = entry.boundingClientRect.height;
    const bottom = entry.intersectionRect.bottom - entry.boundingClientRect.top;
    const clipped = entry.isIntersecting && bottom > 0 && bottom < height - 2;
    if (clipped) root.style.setProperty('--cb-visible-height', bottom + 'px');
    else root.style.removeProperty('--cb-visible-height');
    root.toggleAttribute('data-cb-clipped', clipped);
    onChange(clipped ? bottom : null);
  }, { threshold: Array.from({ length: 201 }, (_, i) => i / 200) });
  observer.observe(root);
}

function keepInputVisible(container, input) {
  if (document.activeElement !== input) return;
  const rect = input.getBoundingClientRect();
  const view = container.getBoundingClientRect();
  if (rect.bottom > view.bottom - 12 || rect.top < view.top + 12) {
    container.scrollTop += rect.top - view.top - (view.height - rect.height) / 2;
  }
}
`;

export function renderLoginHtml(errorMsg = '') {
  const errBanner = errorMsg
    ? `<div class="err" role="alert">${escapeHtml(errorMsg)}</div>`
    : '';
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#181a17">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="/_cb/manifest.webmanifest">
<link rel="icon" href="/_cb/icon.svg" type="image/svg+xml">
<title>云端浏览器 · 登录</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 24px;
    font-family: Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Noto Sans CJK SC", sans-serif;
    background:
      radial-gradient(640px 420px at 50% -10%, rgba(238, 239, 233, .045), transparent 68%),
      #111310;
    color: #eeefe9;
    -webkit-font-smoothing: antialiased;
  }
  html[data-cb-clipped] { overflow: hidden; }
  html[data-cb-clipped] body {
    height: var(--cb-visible-height); min-height: 0; overflow-y: auto;
    align-items: safe center; padding-block: 12px;
  }
  .card {
    width: min(100%, 372px); padding: 26px 24px 22px; border-radius: 20px;
    background: #181a17;
    border: 1px solid rgba(238, 239, 233, .10);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, .05),
      0 28px 72px -16px rgba(0, 0, 0, .68);
  }
  .brand { display: flex; align-items: center; gap: 13px; margin-bottom: 22px; }
  .brand img {
    width: 42px; height: 42px; border-radius: 11px;
    box-shadow: 0 6px 18px rgba(0, 0, 0, .35);
  }
  .brand h1 { margin: 0; font-size: 17px; font-weight: 620; letter-spacing: -.018em; color: #eeefe9; }
  .brand p { margin: 3px 0 0; font-size: 12px; color: #9ea497; }
  label {
    display: block; font-size: 12px; font-weight: 540;
    color: #a6aba0; margin-bottom: 8px;
  }
  input {
    width: 100%; height: 44px; padding: 0 13px; border-radius: 11px;
    border: 1px solid rgba(238, 239, 233, .13);
    background: #121411;
    color: #eeefe9; font-size: 16px; outline: none;
    transition: border-color .16s ease, box-shadow .16s ease, background-color .16s ease;
  }
  input::placeholder { color: #676d61; }
  input:focus {
    background: #151714;
    border-color: rgba(99, 189, 145, .62);
    box-shadow: 0 0 0 3px rgba(99, 189, 145, .14);
  }
  button {
    width: 100%; height: 44px; margin-top: 14px; border: 0; border-radius: 11px;
    background: #f2f3ee;
    color: #181a17; font-size: 14px; font-weight: 620; letter-spacing: -.01em; cursor: pointer;
    transition: transform .13s ease, background-color .15s ease, opacity .15s ease;
  }
  button:hover:not(:disabled) { background: #ffffff; }
  button:active:not(:disabled) { transform: scale(.985); }
  button:disabled { opacity: .58; cursor: wait; }
  .err {
    margin: 0 0 14px; padding: 10px 12px; border-radius: 11px;
    background: rgba(240, 138, 128, .11); border: 1px solid rgba(240, 138, 128, .28);
    color: #ffb8b0; font-size: 12.5px;
  }
  .hint { margin-top: 16px; font-size: 11.5px; color: #767c70; text-align: center; }
</style>
</head>
<body>
  <form class="card" id="loginForm" method="post" action="/_cb/api/login">
    <div class="brand">
      <img src="/_cb/icon.svg" alt="">
      <div>
        <h1>云端浏览器</h1>
        <p>Persistent Chrome · 人机协同接管</p>
      </div>
    </div>
    ${errBanner}
    <div id="jsErr" class="err" style="display:none" role="alert"></div>
    <label for="pw">访问密码</label>
    <input id="pw" name="password" type="password" autocomplete="current-password" required autofocus placeholder="输入访问密码">
    <button id="submitBtn" type="submit">进入云端浏览器</button>
    <div class="hint">登录态保持 30 天 · 空闲自动休眠释放内存</div>
  </form>
<script>
const form = document.getElementById('loginForm');
const pw = document.getElementById('pw');
${embeddedViewport}
observeEmbeddedViewport(bottom => {
  if (bottom !== null) keepInputVisible(document.body, pw);
});
const btn = document.getElementById('submitBtn');
const errEl = document.getElementById('jsErr');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errEl.style.display = 'none';
  btn.disabled = true;
  btn.textContent = '验证中…';
  try {
    const res = await fetch('/_cb/api/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw.value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || '登录失败');
    location.replace('/');
  } catch (err) {
    errEl.textContent = err.message || '登录失败';
    errEl.style.display = 'block';
    btn.disabled = false;
    btn.textContent = '进入云端浏览器';
    pw.select();
  }
});
</script>
</body>
</html>`;
}

// Injected synchronously into Selkies index.html ONLY when loaded via /?raw=1&cb_shell=1
// (plain /?raw=1 stays 100% untouched for emergency diagnostics).
export function renderSelkiesShellInjection() {
  return `<style id="cbShellStyle">
.sidebar, .toggle-handle, .player-gamepad-button, .virtual-keyboard-button, #touch-gamepad-host {
  display: none !important; visibility: hidden !important; pointer-events: none !important;
}
html, body, .video-container {
  background: #111310 !important;
}
html, body, .video-container, #overlayInput, #videoCanvas {
  touch-action: none !important; overscroll-behavior: none !important;
  -webkit-user-select: none !important; user-select: none !important;
}
</style>
<script id="cbShellBoot">
(function () {
  var sp = new URLSearchParams(window.location.search);
  // Do not negotiate a full device-pixel desktop while the touch
  // client is still initialising its CSS scale.
  window.__cbForceCssFit = sp.get('cb_fit') === 'css';
  window.__cbAllowRemoteResize = sp.get('cb_resize') === '1' && !window.__cbForceCssFit;
  window.__cbLocalAudioMuted = sp.get('cb_muted') === '1';
  window.__cbStreamDims = { w: 0, h: 0 };
  window.__cbWsReady = false;
  window.__cbResizeSent = false;
  window.__cbAudioContexts = [];

  // Prevent Selkies serverSettings sync from reverting mobile CSS-scaled sessions
  // back to HiDPI (e.g. 264 DPI / 2.75x zoom) on high-DPR phones.
  var latestSocket = null;
  if (window.__cbForceCssFit) {
    window.addEventListener('message', function (ev) {
      if (ev.origin !== window.location.origin || !ev.data || typeof ev.data !== 'object') return;
      if (ev.data.type === 'setUseCssScaling' && ev.data.value === false) {
        ev.stopImmediatePropagation();
        return;
      }
      if (ev.data.type === 'serverSettings' && ev.data.payload && ev.data.payload.scaling_dpi) {
        var srvDpi = Number(ev.data.payload.scaling_dpi.value);
        if (Number.isFinite(srvDpi) && srvDpi !== 96 && latestSocket && latestSocket.readyState === 1) {
          try {
            origSend.call(latestSocket, 'SETTINGS,' + JSON.stringify({
              useCssScaling: true,
              scaling_dpi: 96,
              displayScale: 1,
            }));
          } catch (e) {}
        }
      }
    }, true);
  }

  function wrapAudioCtx(Ctor) {
    if (typeof Ctor !== 'function') return Ctor;
    return function WrappedAudioContext() {
      var args = Array.prototype.slice.call(arguments);
      var ctx = new (Function.prototype.bind.apply(Ctor, [null].concat(args)))();
      try {
        window.__cbAudioContexts.push(ctx);
        if (window.__cbLocalAudioMuted && ctx.state === 'running') {
          ctx.suspend().catch(function () {});
        }
      } catch (e) {}
      return ctx;
    };
  }
  try {
    if (typeof window.AudioContext === 'function') {
      var OrigAC = window.AudioContext;
      var WrappedAC = wrapAudioCtx(OrigAC);
      WrappedAC.prototype = OrigAC.prototype;
      window.AudioContext = WrappedAC;
    }
    if (typeof window.webkitAudioContext === 'function') {
      var OrigWAC = window.webkitAudioContext;
      var WrappedWAC = wrapAudioCtx(OrigWAC);
      WrappedWAC.prototype = OrigWAC.prototype;
      window.webkitAudioContext = WrappedWAC;
    }
  } catch (e) {}

  window.__cbSetLocalAudioMuted = function (muted) {
    window.__cbLocalAudioMuted = Boolean(muted);
    var list = window.__cbAudioContexts || [];
    for (var i = 0; i < list.length; i++) {
      var ctx = list[i];
      if (!ctx || ctx.state === 'closed') continue;
      try {
        if (window.__cbLocalAudioMuted) ctx.suspend().catch(function () {});
        else ctx.resume().catch(function () {});
      } catch (e) {}
    }
    try {
      var els = document.querySelectorAll('audio, video');
      for (var j = 0; j < els.length; j++) els[j].muted = window.__cbLocalAudioMuted;
    } catch (e) {}
  };

  // Gate Selkies client-side enable_resize so non-resizing clients never stretch canvas or send r,WxH
  try {
    Object.defineProperty(window, 'enable_resize', {
      configurable: true,
      get: function () { return Boolean(window.__cbAllowRemoteResize); },
      set: function () {},
    });
  } catch (e) {}

  window.__cbRefitLocalCanvas = function () {
    if (window.__cbAllowRemoteResize) return;
    var dims = window.__cbStreamDims;
    var canvas = document.getElementById('videoCanvas');
    var w = (dims && dims.w > 0) ? dims.w : (canvas && canvas.width > 0 ? canvas.width : 0);
    var h = (dims && dims.h > 0) ? dims.h : (canvas && canvas.height > 0 ? canvas.height : 0);
    if (!w || !h) return;
    var box = document.querySelector('.video-container') || document.body;
    var cw = (box && box.clientWidth) || window.innerWidth;
    var ch = (box && box.clientHeight) || window.innerHeight;
    if (!cw || !ch) return;
    var aspect = w / h;
    var boxAspect = cw / ch;
    var letterboxed = Math.abs(aspect - boxAspect) > 0.08;
    var padX = letterboxed && cw > 240 ? Math.min(16, Math.round(cw * 0.025)) : 0;
    var padY = letterboxed && ch > 320 ? Math.min(20, Math.round(ch * 0.03)) : 0;
    var availW = Math.max(120, cw - padX * 2);
    var availH = Math.max(120, ch - padY * 2);
    var rw, rh;
    if (aspect > availW / availH) {
      rw = availW;
      rh = availW / aspect;
    } else {
      rh = availH;
      rw = availH * aspect;
    }
    var left = Math.floor((cw - rw) / 2);
    var top = Math.floor((ch - rh) / 2);
    var framed = (ch - rh) >= 24 || (cw - rw) >= 24;
    var ids = ['videoCanvas', 'videoStream', 'videoWorkerCanvas', 'overlayInput'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      el.style.position = 'absolute';
      el.style.width = rw + 'px';
      el.style.height = rh + 'px';
      el.style.left = left + 'px';
      el.style.top = top + 'px';
      el.style.borderRadius = framed ? '10px' : '';
      el.style.overflow = framed ? 'hidden' : '';
      if (ids[i] !== 'overlayInput') {
        el.style.boxShadow = framed ? '0 0 0 1px rgba(238, 239, 233, 0.10), 0 24px 64px rgba(0, 0, 0, 0.56)' : '';
      }
    }
    try {
      window.parent.postMessage({
        type: 'cbStreamLayout',
        rw: Math.round(rw),
        rh: Math.round(rh),
        cw: Math.round(cw),
        ch: Math.round(ch),
        top: top,
        left: left,
      }, window.location.origin);
    } catch (e) {}
    try {
      if (window.webrtcInput && typeof window.webrtcInput.resize === 'function') {
        window.webrtcInput.resize();
      }
    } catch (e) {}
  };

  function syncDimsFromDom() {
    var canvas = document.getElementById('videoCanvas');
    var video = document.getElementById('videoStream');
    // A hidden fallback canvas may have the local window size while the
    // visible video is still using another controller's desktop size.
    var worker = document.getElementById('videoWorkerCanvas');
    var visible = video && video.clientWidth && video.videoWidth ? video
      : worker && worker.clientWidth && worker.width ? worker : canvas;
    var w = visible === video ? video && video.videoWidth : visible && visible.width;
    var h = visible === video ? video && video.videoHeight : visible && visible.height;
    if (w > 0 && h > 0 && (window.__cbStreamDims.w !== w || window.__cbStreamDims.h !== h)) {
      window.__cbStreamDims = { w: w, h: h };
      try {
        window.parent.postMessage({ type: 'cbStreamDims', w: w, h: h }, window.location.origin);
      } catch (e) {}
      if (!window.__cbAllowRemoteResize) window.__cbRefitLocalCanvas();
    }
  }
  setInterval(syncDimsFromDom, 900);

  function scheduleRefit() {
    syncDimsFromDom();
    if (window.__cbAllowRemoteResize) return;
    requestAnimationFrame(function () { window.__cbRefitLocalCanvas(); });
    setTimeout(function () { syncDimsFromDom(); window.__cbRefitLocalCanvas(); }, 180);
    setTimeout(function () { syncDimsFromDom(); window.__cbRefitLocalCanvas(); }, 700);
    setTimeout(function () { syncDimsFromDom(); window.__cbRefitLocalCanvas(); }, 1500);
  }

  // Spy on Selkies WebSocket messages for stream_resolution & guard outgoing remote resize commands
  var origSend = WebSocket.prototype.send;
  var spiedSockets = new WeakSet();
  WebSocket.prototype.send = function (data) {
    window.__cbWsReady = true;
    latestSocket = this;
    if (!spiedSockets.has(this)) {
      spiedSockets.add(this);
      this.addEventListener('message', function (ev) {
        if (typeof ev.data !== 'string' || ev.data.charCodeAt(0) !== 123) return;
        if (ev.data.indexOf('stream_resolution') < 0) return;
        try {
          var parsed = JSON.parse(ev.data);
          if (parsed && parsed.type === 'stream_resolution' && parsed.width > 0 && parsed.height > 0) {
            window.__cbWsReady = true;
            window.__cbStreamDims = { w: Number(parsed.width), h: Number(parsed.height) };
            try {
              window.parent.postMessage({
                type: 'cbStreamDims',
                w: window.__cbStreamDims.w,
                h: window.__cbStreamDims.h,
              }, window.location.origin);
            } catch (e) {}
            scheduleRefit();
          }
        } catch (e) {}
      });
    }
    if (typeof data === 'string') {
      if (window.__cbAllowRemoteResize) {
        if (window.__cbForceCssFit) {
          if (data.indexOf('s,') === 0) {
            data = 's,96';
          } else if (data.indexOf('r,') === 0) {
            var rm = /^r,(\\d+)x(\\d+)$/.exec(data);
            if (!rm || Math.abs(Number(rm[1]) - window.innerWidth) > 20 || Math.abs(Number(rm[2]) - window.innerHeight) > 20) {
              var cssW = Math.max(2, window.innerWidth - (window.innerWidth % 2));
              var cssH = Math.max(2, window.innerHeight - (window.innerHeight % 2));
              data = 'r,' + cssW + 'x' + cssH;
            }
            window.__cbResizeSent = true;
          } else if (data.indexOf('SETTINGS,') === 0) {
            try {
              var fitCfg = JSON.parse(data.slice(9));
              if (fitCfg && typeof fitCfg === 'object') {
                fitCfg.useCssScaling = true;
                fitCfg.scaling_dpi = 96;
                fitCfg.displayScale = 1;
                if (fitCfg.initialClientWidth != null) fitCfg.initialClientWidth = Math.max(2, window.innerWidth - (window.innerWidth % 2));
                if (fitCfg.initialClientHeight != null) fitCfg.initialClientHeight = Math.max(2, window.innerHeight - (window.innerHeight % 2));
                data = 'SETTINGS,' + JSON.stringify(fitCfg);
              }
            } catch (e) {}
          }
        } else if (data.indexOf('r,') === 0) {
          window.__cbResizeSent = true;
        }
      } else {
        if (data.indexOf('r,') === 0 || data.indexOf('s,') === 0) {
          return;
        }
        if (data.indexOf('SETTINGS,') === 0) {
          try {
            var cfg = JSON.parse(data.slice(9));
            if (cfg && typeof cfg === 'object') {
              delete cfg.initialClientWidth;
              delete cfg.initialClientHeight;
              delete cfg.manual_resolution;
              delete cfg.manual_width;
              delete cfg.manual_height;
              delete cfg.scaling_dpi;
              delete cfg.displayScale;
              delete cfg.useCssScaling;
              data = 'SETTINGS,' + JSON.stringify(cfg);
            }
          } catch (e) {}
        }
      }
    }
    return origSend.call(this, data);
  };

  window.addEventListener('resize', function () {
    if (!window.__cbAllowRemoteResize) scheduleRefit();
  });

  // Sync live media pipeline status to parent shell & auto-disable unused Gamepad polling
  var gamepadDisabledOnce = false;
  window.addEventListener('message', function (ev) {
    if (ev.origin !== window.location.origin || !ev.data || typeof ev.data !== 'object') return;
    var d = ev.data;
    if (d.type === 'sidebarButtonStatusUpdate' || d.type === 'pipelineStatusUpdate') {
      if (d.gamepad === true && !gamepadDisabledOnce) {
        gamepadDisabledOnce = true;
        try { window.postMessage({ type: 'gamepadControl', enabled: false }, window.location.origin); } catch (e) {}
      }
      try {
        window.parent.postMessage({
          type: 'cbMediaStatus',
          video: d.video,
          audio: d.audio,
          microphone: d.microphone,
          webcam: d.webcam,
          gamepad: d.gamepad,
        }, window.location.origin);
      } catch (e) {}
    }
  });
})();
</script>`;
}

export function renderShellHtml({ idleMinutes = 30 } = {}) {
  const iconsJson = JSON.stringify(SVG_ICONS).replace(/<\//g, '<\\/');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#181a17">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="/_cb/manifest.webmanifest">
<link rel="icon" href="/_cb/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/_cb/icon.svg">
<title>云端浏览器</title>
<style>
  :root {
    color-scheme: dark;
    --stage: #111310;
    --chrome: #181a17;
    --glass-bg: rgba(24, 26, 23, .90);
    --glass-bg-strong: rgba(23, 25, 22, .96);
    --surface-1: rgba(238, 239, 233, .048);
    --surface-2: rgba(238, 239, 233, .085);
    --surface-hover: rgba(238, 239, 233, .13);
    --border-subtle: rgba(238, 239, 233, .085);
    --border-strong: rgba(238, 239, 233, .15);
    --specular: inset 0 1px 0 rgba(255, 255, 255, .075);
    --text-primary: #eeefe9;
    --text-secondary: #a6aba0;
    --text-muted: #767c70;
    --ivory: #f2f3ee;
    --ivory-ink: #181a17;
    --accent: #63bd91;
    --emerald: #63bd91;
    --amber: #e1b45a;
    --danger: #f08a80;
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100dvh; overflow: hidden;
    background: var(--stage); color: var(--text-primary); overscroll-behavior: none;
    touch-action: none;
    font-family: Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Noto Sans CJK SC", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .ic { width: 15px; height: 15px; flex: 0 0 auto; display: block; }
  .ic-lg { width: 17px; height: 17px; }

  #streamFrame {
    position: fixed; inset: 0; width: 100%; height: 100%; border: 0; background: var(--stage);
    display: none;
  }
  body.is-touch #streamFrame {
    transition: transform .18s cubic-bezier(.22, 1, .36, 1);
    will-change: transform;
  }
  #streamFrame.ready { display: block; }

  /* Transparent watch-only shield covering #streamFrame while locked */
  #lockShield {
    position: fixed; inset: 0; z-index: 15;
    display: none; background: transparent; cursor: default;
    touch-action: none;
  }
  #lockShield.active { display: block; }

  /* Whisper-quiet preview caption shown only when letterboxed in watch mode */
  #stageCaption {
    position: fixed;
    left: 50%;
    bottom: calc(max(18px, env(safe-area-inset-bottom)) + 54px);
    transform: translateX(-50%);
    z-index: 36;
    max-width: calc(100vw - 32px);
    padding: 0 8px;
    font-size: 11.5px;
    font-weight: 460;
    letter-spacing: .01em;
    color: rgba(238, 239, 233, .44);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
    opacity: 0;
    transition: opacity .22s ease;
  }
  #stageCaption.visible { opacity: 1; }

  /* Unified Warm-Obsidian Floating Command Island (watch mode) */
  #lockPill {
    position: fixed;
    left: 50%;
    bottom: max(18px, env(safe-area-inset-bottom));
    transform: translate(-50%, 10px) scale(.97);
    z-index: 42;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 44px;
    padding: 5px 46px 5px 14px;
    border-radius: 999px;
    background: var(--glass-bg);
    border: 1px solid var(--border-strong);
    box-shadow: var(--specular), 0 18px 44px -12px rgba(0, 0, 0, .68);
    backdrop-filter: blur(22px) saturate(150%);
    -webkit-backdrop-filter: blur(22px) saturate(150%);
    max-width: calc(100vw - 24px);
    opacity: 0; pointer-events: none;
    transition: opacity .22s ease, transform .26s cubic-bezier(.22, 1, .36, 1), border-color .2s ease;
  }
  #lockPill.visible {
    opacity: 1; pointer-events: auto; transform: translate(-50%, 0) scale(1);
  }
  #lockPill.pulse {
    border-color: rgba(238, 239, 233, .38);
    animation: cb-pill-pulse .34s cubic-bezier(.22, 1, .36, 1);
  }
  @keyframes cb-pill-pulse {
    0% { transform: translate(-50%, 0) scale(1); }
    45% { transform: translate(-50%, -2px) scale(1.028); }
    100% { transform: translate(-50%, 0) scale(1); }
  }
  .lock-pill-state {
    display: inline-flex; align-items: center; gap: 7px;
    font-size: 12.5px; font-weight: 530; letter-spacing: -.01em;
    color: var(--text-secondary); white-space: nowrap;
  }
  .lock-dot {
    width: 6.5px; height: 6.5px; border-radius: 50%;
    background: var(--emerald);
    box-shadow: 0 0 0 3px rgba(99, 189, 145, .16);
    animation: cb-breathe 2.8s ease-in-out infinite;
  }
  @keyframes cb-breathe {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: .62; transform: scale(.88); }
  }
  .lock-pill-btn {
    height: 32px; padding: 0 13px; border: 0; border-radius: 999px;
    background: var(--ivory);
    box-shadow: 0 2px 10px rgba(0, 0, 0, .24);
    color: var(--ivory-ink); font-size: 12.5px; font-weight: 620; letter-spacing: -.012em; cursor: pointer;
    display: inline-flex; align-items: center; gap: 5px; white-space: nowrap;
    transition: transform .13s ease, background-color .15s ease;
  }
  .lock-pill-btn .ic { width: 13.5px; height: 13.5px; }
  .lock-pill-btn:hover { background: #ffffff; }
  .lock-pill-btn:active { transform: scale(.96); }
  .pill-sep {
    position: absolute;
    right: 41px;
    top: 50%;
    width: 1px;
    height: 16px;
    transform: translateY(-50%);
    background: var(--border-subtle);
    pointer-events: none;
  }

  /* Wake / Sleep Overlay seamlessly matching OWeb studio card */
  #wakeOverlay {
    position: fixed; inset: 0; display: grid; place-items: center; padding: 24px;
    background: var(--stage);
    z-index: 20;
  }
  #wakeOverlay.hidden { display: none; }
  .wake-card {
    width: min(100%, 376px); padding: 28px 24px; border-radius: 18px; text-align: center;
    background: var(--chrome);
    border: 1px solid var(--border-subtle);
    box-shadow: var(--specular), 0 24px 64px rgba(0, 0, 0, .48);
  }
  .wake-card img { width: 42px; height: 42px; margin-bottom: 14px; border-radius: 11px; }
  .wake-card h2 { margin: 0 0 8px; font-size: 15.5px; font-weight: 610; letter-spacing: -.015em; color: var(--text-primary); }
  .wake-card p { margin: 0 0 18px; font-size: 12.5px; color: var(--text-secondary); line-height: 1.55; }
  .spinner {
    width: 22px; height: 22px; margin: 0 auto 14px; border-radius: 50%;
    border: 2px solid rgba(238, 239, 233, .14); border-top-color: var(--text-primary);
    animation: spin .78s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .btn-primary {
    height: 40px; padding: 0 20px; border: 0; border-radius: 999px;
    background: var(--ivory);
    color: var(--ivory-ink); font-size: 13.5px; font-weight: 610; cursor: pointer;
    transition: background-color .14s ease, transform .12s ease;
  }
  .btn-primary:hover:not(:disabled) { background: #ffffff; }
  .btn-primary:active:not(:disabled) { transform: scale(.97); }
  .btn-primary:disabled { opacity: .55; cursor: wait; }

  /* Tactile tap ripple + edge-swipe indicator for native mobile feel */
  .tap-ripple {
    position: fixed; z-index: 55; width: 34px; height: 34px; margin: -17px 0 0 -17px;
    border-radius: 999px; pointer-events: none;
    border: 1.5px solid rgba(238, 239, 233, .68); background: rgba(238, 239, 233, .14);
    transform: scale(.45); opacity: .95;
    animation: cb-ripple .24s ease-out forwards;
  }
  .tap-ripple.right-click {
    border-color: rgba(225, 180, 90, .82); background: rgba(225, 180, 90, .18);
  }
  @keyframes cb-ripple { to { transform: scale(1.25); opacity: 0; } }
  #edgeHint {
    position: fixed; top: 50%; z-index: 56; width: 40px; height: 40px; margin-top: -20px;
    border-radius: 999px; pointer-events: none; display: none; place-items: center;
    background: var(--glass-bg); border: 1px solid var(--border-strong);
    color: var(--text-primary); font-size: 20px; font-weight: 600;
    box-shadow: var(--specular), 0 10px 26px rgba(0, 0, 0, .5);
    backdrop-filter: blur(18px);
  }

  /* Control Center trigger: integrated seamlessly in #lockPill while locked,
     refined quiet corner orb while actively controlling the browser */
  #dockFab {
    position: fixed;
    left: 0; top: 0;
    z-index: 45;
    width: 38px; height: 38px; border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--glass-bg); color: var(--text-primary);
    backdrop-filter: blur(20px) saturate(150%); -webkit-backdrop-filter: blur(20px) saturate(150%);
    box-shadow: var(--specular), 0 10px 28px -6px rgba(0, 0, 0, .58);
    display: none; place-items: center; cursor: grab;
    padding: 0; touch-action: none; user-select: none; -webkit-user-select: none;
    transition: left .24s cubic-bezier(.22, 1, .36, 1), top .24s cubic-bezier(.22, 1, .36, 1),
      width .2s cubic-bezier(.22, 1, .36, 1), height .2s cubic-bezier(.22, 1, .36, 1),
      opacity .22s ease, transform .16s ease, background-color .16s ease, border-color .16s ease;
  }
  #dockFab.docked-pill {
    width: 34px; height: 34px;
    border-color: transparent;
    background: transparent;
    box-shadow: none;
    backdrop-filter: none; -webkit-backdrop-filter: none;
    color: var(--text-secondary);
    cursor: pointer;
    opacity: 1;
    transition: background-color .14s ease, color .14s ease, transform .14s ease, opacity .18s ease;
  }
  #dockFab.docked-pill:hover {
    background: var(--surface-2);
    color: var(--text-primary);
  }
  #dockFab.docked-pill .fab-dot { display: none; }
  #dockFab.docked-pill .fab-icon .ic { width: 15.5px; height: 15.5px; }
  #dockFab.dragging {
    cursor: grabbing; transition: none !important; opacity: 1 !important; transform: scale(1.06);
    box-shadow: var(--specular), 0 16px 38px rgba(0, 0, 0, .68);
  }
  #dockFab:active:not(.dragging) { transform: scale(.93); }
  #dockFab.open:not(.docked-pill) {
    opacity: 0; pointer-events: none; transform: scale(.86);
  }
  #dockFab.docked-pill.open {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  #dockFab .fab-icon {
    display: grid; place-items: center; pointer-events: none;
    transition: opacity .18s ease, transform .18s ease;
  }
  #dockFab .fab-icon .ic { width: 16px; height: 16px; }
  #dockFab .fab-grip { display: none; }
  #dockFab .fab-dot {
    position: absolute; width: 6.5px; height: 6.5px; border-radius: 50%;
    background: var(--emerald);
    box-shadow: 0 0 0 2px var(--chrome);
    top: 2px; right: 2px; pointer-events: none;
    transition: background-color .2s ease;
  }
  #dockFab .fab-dot.active-control { background: var(--amber); }
  #dockFab .fab-dot.sleep { background: rgba(238, 239, 233, .32); }
  #dockFab.tucked:not(.docked-pill) {
    width: 34px; height: 34px;
    opacity: .48;
    background: rgba(24, 26, 23, .82);
    border-color: var(--border-subtle);
    box-shadow: 0 6px 18px rgba(0, 0, 0, .42);
  }
  #dockFab.tucked:not(.docked-pill) .fab-icon .ic { width: 14.5px; height: 14.5px; }
  @media (hover: hover) {
    #dockFab.tucked:not(.docked-pill):hover { opacity: .96; }
  }
  @media (pointer: coarse), (max-width: 760px) {
    #dockFab.tucked:not(.docked-pill) { width: 36px; height: 36px; opacity: .54; }
  }

  /* Hidden direct live IME sink (font-size 16px prevents iOS auto-zoom) */
  #liveImeSink {
    position: fixed;
    left: 0; top: 40%;
    width: 2px; height: 2px;
    opacity: 0.001;
    border: 0; padding: 0; margin: 0;
    background: transparent; color: transparent; caret-color: transparent;
    font-size: 16px; line-height: 1;
    pointer-events: none; z-index: 1;
    outline: none;
  }

  /* Tap-outside backdrop while panel is open */
  #panelBackdrop {
    position: fixed; inset: 0; z-index: 45;
    display: none; background: rgba(8, 10, 8, .38);
    backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px);
    touch-action: none;
    animation: cb-fade-in .16s ease;
  }
  #panelBackdrop.open { display: block; }
  @keyframes cb-fade-in { from { opacity: 0; } to { opacity: 1; } }

  /* Warm Obsidian Studio Control Center Panel (desktop popover + mobile floating sheet) */
  #dockPanel {
    position: fixed;
    right: max(12px, env(safe-area-inset-right));
    bottom: calc(max(14px, env(safe-area-inset-bottom)) + 54px);
    z-index: 46;
    width: min(calc(100vw - 24px), 344px);
    max-height: min(82dvh, 600px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 14px;
    border-radius: 20px;
    background: var(--glass-bg-strong);
    border: 1px solid var(--border-strong);
    box-shadow:
      var(--specular),
      0 26px 68px -12px rgba(0, 0, 0, .74),
      0 6px 18px rgba(0, 0, 0, .34);
    backdrop-filter: blur(28px) saturate(160%);
    -webkit-backdrop-filter: blur(28px) saturate(160%);
    display: none;
    gap: 11px;
    scrollbar-width: thin;
    scrollbar-color: rgba(238, 239, 233, .14) transparent;
  }
  #dockPanel.open {
    display: grid;
    animation: cb-panel-in .2s cubic-bezier(.22, 1, .36, 1);
  }
  #dockPanel.centered-pop {
    left: 50%;
    right: auto;
    top: auto;
    bottom: calc(max(18px, env(safe-area-inset-bottom)) + 54px);
    transform: translateX(-50%);
  }
  #dockPanel.centered-pop.open {
    animation: cb-panel-in-center .2s cubic-bezier(.22, 1, .36, 1);
  }
  @keyframes cb-panel-in {
    from { opacity: 0; transform: translateY(8px) scale(.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes cb-panel-in-center {
    from { opacity: 0; transform: translate(-50%, 8px) scale(.98); }
    to { opacity: 1; transform: translate(-50%, 0) scale(1); }
  }
  .sheet-grabber {
    display: none;
    width: 34px; height: 3.5px; border-radius: 999px;
    background: rgba(238, 239, 233, .20);
    margin: -4px auto 2px;
    touch-action: none;
  }
  .dock-head {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    touch-action: none;
  }
  .dock-title {
    font-size: 13.5px; font-weight: 610; letter-spacing: -.015em;
    display: flex; align-items: center; gap: 8px; min-width: 0;
  }
  .dot {
    width: 7.5px; height: 7.5px; border-radius: 50%; flex: 0 0 auto;
    background: var(--emerald);
    box-shadow: 0 0 0 3px rgba(99, 189, 145, .15);
  }
  .dot.active-control {
    background: var(--amber);
    box-shadow: 0 0 0 3px rgba(225, 180, 90, .18);
  }
  .dot.sleep { background: rgba(238, 239, 233, .32); box-shadow: none; }
  .mode-badge {
    font-size: 10.5px; font-weight: 560; padding: 2px 8px; border-radius: 999px;
    background: rgba(99, 189, 145, .12); color: #8fd4b2;
    border: 1px solid rgba(99, 189, 145, .24);
    white-space: nowrap;
  }
  .mode-badge.unlocked {
    background: rgba(225, 180, 90, .13); color: #ebd08f;
    border-color: rgba(225, 180, 90, .28);
  }
  .dock-meta {
    font-size: 11px; color: var(--text-muted); white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .dock-head-right { display: inline-flex; align-items: center; gap: 8px; flex: 0 0 auto; }
  .panel-close {
    width: 26px; height: 26px; border: 1px solid var(--border-subtle);
    border-radius: 999px; background: var(--surface-1);
    color: var(--text-secondary); cursor: pointer;
    display: inline-grid; place-items: center; padding: 0;
    transition: background-color .15s ease, color .15s ease, transform .12s ease;
  }
  .panel-close .ic { width: 13px; height: 13px; }
  .panel-close:hover { background: var(--surface-hover); color: var(--text-primary); }
  .panel-close:active { transform: scale(.92); }

  .dock-section { display: grid; gap: 6px; }
  .dock-label {
    font-size: 11px; font-weight: 560; color: var(--text-muted);
    letter-spacing: .01em; padding: 0 2px;
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
  }
  .count-pill {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 18px; height: 17px; padding: 0 5px; border-radius: 999px;
    background: var(--surface-2); color: var(--text-secondary);
    font-size: 10.5px; font-weight: 600; font-variant-numeric: tabular-nums;
  }

  /* Primary Action Row */
  .control-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 7px; }
  .two-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }

  .mini-btn {
    height: 36px; padding: 0 11px; border-radius: 10px; flex: 0 0 auto;
    border: 1px solid var(--border-subtle); background: var(--surface-1);
    color: var(--text-primary); font-size: 12.5px; font-weight: 540; letter-spacing: -.01em;
    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    text-decoration: none; white-space: nowrap;
    transition: background-color .15s ease, border-color .15s ease, color .15s ease, transform .12s ease;
  }
  .mini-btn:hover:not(:disabled) {
    background: var(--surface-hover); border-color: var(--border-strong);
  }
  .mini-btn:active:not(:disabled) { transform: scale(.975); }
  .mini-btn.primary {
    background: var(--ivory);
    border-color: transparent;
    color: var(--ivory-ink);
    font-weight: 610;
  }
  .mini-btn.primary:hover:not(:disabled) { background: #ffffff; border-color: transparent; }
  .mini-btn.amber {
    background: rgba(225, 180, 90, .12); border-color: rgba(225, 180, 90, .28);
    color: #ebd08f;
  }
  .mini-btn.amber:hover:not(:disabled) {
    background: rgba(225, 180, 90, .19); border-color: rgba(225, 180, 90, .42);
  }
  .mini-btn.danger {
    color: #f3a49b; border-color: rgba(240, 138, 128, .22);
    background: rgba(240, 138, 128, .09);
  }
  .mini-btn.danger:hover:not(:disabled) {
    background: rgba(240, 138, 128, .16); border-color: rgba(240, 138, 128, .36);
  }
  .mini-btn:disabled { opacity: .45; cursor: not-allowed; }

  /* Compact Horizontal Media Pills */
  .media-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .media-btn {
    position: relative;
    height: 36px; padding: 0 8px; border-radius: 10px;
    border: 1px solid var(--border-subtle); background: var(--surface-1);
    color: var(--text-secondary); cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    transition: background-color .16s ease, border-color .16s ease, color .16s ease, transform .12s ease;
  }
  .media-btn:hover { background: var(--surface-2); color: var(--text-primary); }
  .media-btn:active { transform: scale(.96); }
  .media-btn .m-ic { display: grid; place-items: center; }
  .media-btn .m-ic .ic { width: 14px; height: 14px; }
  .media-btn .m-lbl { font-size: 11.5px; font-weight: 540; letter-spacing: -.005em; line-height: 1; white-space: nowrap; }
  .media-btn .m-ind {
    width: 5px; height: 5px; border-radius: 50%; flex: 0 0 auto;
    background: rgba(238, 239, 233, .16);
    transition: background-color .16s ease;
  }
  .media-btn.on {
    background: rgba(99, 189, 145, .13);
    border-color: rgba(99, 189, 145, .32);
    color: var(--text-primary);
  }
  .media-btn.on .m-ic { color: var(--emerald); }
  .media-btn.on .m-ind { background: var(--emerald); }

  /* Spotlight-style unified Quick Input Pill */
  .input-shell {
    display: flex; align-items: center; gap: 4px;
    padding: 3px 3px 3px 11px; border-radius: 11px;
    border: 1px solid var(--border-subtle);
    background: rgba(17, 19, 16, .68);
    transition: border-color .16s ease, box-shadow .16s ease, background-color .16s ease;
  }
  .input-shell:focus-within {
    background: rgba(17, 19, 16, .92);
    border-color: rgba(99, 189, 145, .52);
    box-shadow: 0 0 0 2.5px rgba(99, 189, 145, .13);
  }
  .input-shell input {
    flex: 1 1 auto; min-width: 0; height: 32px; border: 0; padding: 0;
    background: transparent; color: var(--text-primary); font-size: 13px; outline: none;
  }
  .input-shell input::placeholder { color: var(--text-muted); }
  .input-icon-btn {
    width: 30px; height: 30px; border-radius: 8px; border: 0;
    background: transparent; color: var(--text-secondary); cursor: pointer;
    display: inline-grid; place-items: center; flex: 0 0 auto; padding: 0;
    transition: background-color .14s ease, color .14s ease;
  }
  .input-icon-btn:hover { background: var(--surface-2); color: var(--text-primary); }
  .input-send-btn {
    height: 30px; padding: 0 11px; border-radius: 8px; border: 0;
    background: var(--ivory);
    color: var(--ivory-ink); font-size: 12px; font-weight: 610; cursor: pointer;
    display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto;
    transition: background-color .14s ease, transform .12s ease;
  }
  .input-send-btn .ic { width: 12.5px; height: 12.5px; }
  .input-send-btn:hover { background: #ffffff; }
  .input-send-btn:active { transform: scale(.96); }

  /* Inset Card Containers for Files & Tabs */
  .files-drawer {
    display: none; gap: 4px; max-height: 132px; overflow-y: auto;
    padding: 4px; border-radius: 11px;
    background: rgba(14, 16, 13, .62); border: 1px solid var(--border-subtle);
  }
  .files-drawer.open { display: grid; }
  .file-item {
    display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 8px;
    background: rgba(238, 239, 233, .03);
    transition: background-color .14s ease;
  }
  .file-item:hover { background: var(--surface-2); }
  .file-ic { color: var(--text-muted); flex: 0 0 auto; display: grid; place-items: center; }
  .file-link {
    flex: 1 1 auto; min-width: 0; text-decoration: none; color: var(--text-primary);
    display: grid; gap: 1px;
  }
  .file-link:hover .file-name { color: #ffffff; }
  .file-name {
    font-size: 12px; font-weight: 540; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .file-sub { font-size: 10.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; }

  .tabs-list {
    display: grid; gap: 3px; max-height: 128px; overflow-y: auto;
    padding: 4px; border-radius: 11px;
    background: rgba(14, 16, 13, .62); border: 1px solid var(--border-subtle);
  }
  .tab-item {
    display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 8px;
    background: transparent;
    transition: background-color .14s ease;
  }
  .tab-item:hover { background: var(--surface-2); }
  .tab-ic { color: var(--text-muted); flex: 0 0 auto; display: grid; place-items: center; }
  .tab-main {
    flex: 1 1 auto; min-width: 0; border: 0; background: transparent; color: var(--text-primary);
    text-align: left; cursor: pointer; padding: 0;
  }
  .tab-main:hover .tab-title { color: #ffffff; }
  .tab-title {
    display: block; font-size: 12px; font-weight: 540;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tab-url {
    display: block; font-size: 10.5px; color: var(--text-muted);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .item-del {
    width: 24px; height: 24px; border: 0; border-radius: 7px; background: transparent;
    color: var(--text-muted); cursor: pointer; flex: 0 0 auto;
    display: inline-grid; place-items: center; padding: 0;
    transition: background-color .14s ease, color .14s ease;
  }
  .item-del .ic { width: 13px; height: 13px; }
  .item-del:hover { background: rgba(240, 138, 128, .16); color: #f3a49b; }

  /* Subtle Footer Strip (hides iframe-blocked fullscreen & logout when embedded in OWeb) */
  .dock-footer {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px;
    padding-top: 9px; border-top: 1px solid var(--border-subtle);
  }
  body.is-embedded .dock-footer { grid-template-columns: minmax(0, 1fr); }
  body.is-embedded .standalone-only { display: none !important; }
  .dock-footer .mini-btn { height: 34px; font-size: 12px; padding: 0 8px; border-radius: 9px; }
  .dock-footer .mini-btn .ic { width: 14px; height: 14px; }

  .touch-only { display: none; }
  body.is-touch .touch-only { display: inline-grid; }
  .touch-only-grid { display: none; }
  body.is-touch .touch-only-grid { display: grid; }

  #toast {
    position: fixed; left: 50%; top: max(12px, env(safe-area-inset-top)); transform: translateX(-50%);
    z-index: 60; padding: 7px 14px; border-radius: 999px; font-size: 12px; font-weight: 520;
    background: var(--glass-bg-strong); border: 1px solid var(--border-strong); color: var(--text-primary);
    box-shadow: var(--specular), 0 12px 32px rgba(0, 0, 0, .54);
    backdrop-filter: blur(20px) saturate(150%); -webkit-backdrop-filter: blur(20px) saturate(150%);
    display: none; white-space: nowrap;
    max-width: calc(100vw - 28px); overflow: hidden; text-overflow: ellipsis;
  }

  @media (pointer: coarse), (max-width: 760px) {
    #dockPanel,
    #dockPanel.centered-pop {
      left: 10px; right: 10px; width: auto; top: auto; transform: none;
      bottom: max(10px, env(safe-area-inset-bottom));
      border-radius: 20px;
      padding: 12px 14px 14px;
    }
    #dockPanel.centered-pop.open { animation: cb-panel-in .2s cubic-bezier(.22, 1, .36, 1); }
    html[data-cb-clipped] #dockPanel,
    html[data-cb-clipped] #dockPanel.centered-pop {
      bottom: calc(100dvh - var(--cb-visible-height) + 8px);
      max-height: min(82dvh, 600px, var(--cb-visible-height) - 16px);
    }
    .sheet-grabber { display: block; }
    .input-shell input { font-size: 16px; height: 34px; }
    .mini-btn { height: 38px; }
    .media-btn { height: 38px; }
    .dock-footer .mini-btn { height: 36px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .lock-dot, .spinner, #dockPanel.open, #lockPill.pulse { animation: none; }
  }
</style>
</head>
<body>
  <div id="toast" role="status"></div>
  <div id="edgeHint" aria-hidden="true">‹</div>
  <div id="wakeOverlay">
    <div class="wake-card">
      <img src="/_cb/icon.svg" alt="">
      <div id="wakeSpinner" class="spinner"></div>
      <h2 id="wakeTitle">正在连接云端浏览器…</h2>
      <p id="wakeDesc">首次唤醒约需 3–6 秒，持久化 Cookie 与 AI 接管通道同步就绪。</p>
      <button id="wakeBtn" class="btn-primary" type="button" style="display:none">唤醒云端浏览器</button>
    </div>
  </div>

  <iframe id="streamFrame" title="Cloud Browser" tabindex="-1" allow="clipboard-read; clipboard-write; fullscreen; autoplay; microphone; camera"></iframe>
  <div id="lockShield" aria-hidden="true"></div>

  <div id="stageCaption" aria-hidden="true">共享桌面预览 · 点击「接管操作」自适应本机</div>

  <!-- Watch-only unified floating command island -->
  <div id="lockPill" role="region" aria-label="旁观防干扰状态">
    <span class="lock-pill-state">
      <span class="lock-dot" aria-hidden="true"></span>
      <span id="lockPillText">旁观中 · 防干扰</span>
    </span>
    <button id="takeoverPillBtn" class="lock-pill-btn" type="button">${SVG_ICONS.hand}<span>接管操作</span></button>
    <span class="pill-sep" aria-hidden="true"></span>
  </div>

  <!-- Direct live mobile keyboard sink -->
  <input id="liveImeSink" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="手机直接键盘输入">

  <!-- Hidden file picker for uploading files directly to container Downloads -->
  <input id="uploadFileInput" type="file" multiple style="display:none">

  <button id="dockFab" type="button" title="打开控制中心" aria-label="打开控制中心" aria-expanded="false">
    <span id="fabIcon" class="fab-icon">${SVG_ICONS.sliders}</span>
    <span class="fab-grip" aria-hidden="true"></span>
    <span id="fabDot" class="fab-dot" aria-hidden="true"></span>
  </button>

  <div id="panelBackdrop" aria-hidden="true"></div>

  <section id="dockPanel" aria-label="云端浏览器控制中心">
    <div id="sheetGrabber" class="sheet-grabber" aria-hidden="true"></div>
    <div id="dockHeader" class="dock-head">
      <div class="dock-title">
        <span id="statusDot" class="dot"></span>
        <span>云端浏览器</span>
        <span id="modeBadge" class="mode-badge">旁观中</span>
      </div>
      <div class="dock-head-right">
        <span id="idleInfo" class="dock-meta">空闲 ${idleMinutes}m</span>
        <button id="panelCloseBtn" class="panel-close" type="button" title="关闭面板" aria-label="关闭面板">${SVG_ICONS.close}</button>
      </div>
    </div>

    <div class="control-grid">
      <button id="toggleLockBtn" class="mini-btn primary" type="button">${SVG_ICONS.hand}<span>接管操作</span></button>
      <button id="fitScreenBtn" class="mini-btn" type="button" title="让云端 Chrome 分辨率适配当前设备屏幕">${SVG_ICONS.fit}<span>适配本机</span></button>
    </div>

    <div class="dock-section">
      <form id="typeForm" class="input-shell">
        <input id="typeInput" type="text" placeholder="输入中文或验证码直注光标…" autocomplete="off">
        <button id="pasteClipboardBtn" class="input-icon-btn touch-only" type="button" title="粘贴本机剪贴板" aria-label="粘贴本机剪贴板">${SVG_ICONS.clipboard}</button>
        <button class="input-send-btn" type="submit"><span>发送</span>${SVG_ICONS.send}</button>
      </form>
    </div>

    <div class="dock-section">
      <div class="dock-label"><span>标签页</span><span id="tabsCount" class="count-pill">0</span></div>
      <div id="tabsList" class="tabs-list"></div>
    </div>

    <div class="dock-section">
      <div class="dock-label"><span>媒体通道</span></div>
      <div class="media-grid">
        <button id="audioToggleBtn" class="media-btn on" type="button" aria-pressed="true">
          <span class="m-ic">${SVG_ICONS.volumeOn}</span>
          <span class="m-lbl">声音</span>
          <span class="m-ind" aria-hidden="true"></span>
        </button>
        <button id="micToggleBtn" class="media-btn" type="button" aria-pressed="false">
          <span class="m-ic">${SVG_ICONS.micOff}</span>
          <span class="m-lbl">麦克风</span>
          <span class="m-ind" aria-hidden="true"></span>
        </button>
        <button id="camToggleBtn" class="media-btn" type="button" aria-pressed="false">
          <span class="m-ic">${SVG_ICONS.camOff}</span>
          <span class="m-lbl">摄像头</span>
          <span class="m-ind" aria-hidden="true"></span>
        </button>
      </div>
    </div>

    <div class="dock-section">
      <div class="dock-label"><span>文件互传</span><span id="uploadProgressMeta" class="dock-meta"></span></div>
      <div class="two-grid">
        <button id="uploadFileBtn" class="mini-btn" type="button">${SVG_ICONS.upload}<span>上传云端</span></button>
        <button id="toggleFilesBtn" class="mini-btn" type="button">${SVG_ICONS.download}<span>云端文件</span><span id="filesCount" class="count-pill">0</span></button>
      </div>
      <div id="filesDrawer" class="files-drawer"></div>
    </div>

    <div class="two-grid touch-only-grid">
      <button id="panelKeyboardBtn" class="mini-btn" type="button">${SVG_ICONS.keyboard}<span>唤起键盘</span></button>
      <button id="toggleTouchModePanelBtn" class="mini-btn" type="button">${SVG_ICONS.touch}<span>触屏滚动</span></button>
    </div>

    <div class="dock-footer">
      <button id="fullscreenBtn" class="mini-btn standalone-only" type="button">${SVG_ICONS.expand}<span>全屏</span></button>
      <button id="sleepBtn" class="mini-btn danger" type="button">${SVG_ICONS.moon}<span>休眠释放内存</span></button>
      <button id="logoutBtn" class="mini-btn standalone-only" type="button">${SVG_ICONS.logout}<span>退出</span></button>
    </div>
  </section>

<script>
const ICONS = ${iconsJson};

const frame = document.getElementById('streamFrame');
const lockShield = document.getElementById('lockShield');
const stageCaption = document.getElementById('stageCaption');
const lockPill = document.getElementById('lockPill');
const lockPillText = document.getElementById('lockPillText');
const takeoverPillBtn = document.getElementById('takeoverPillBtn');
const overlay = document.getElementById('wakeOverlay');
const wakeSpinner = document.getElementById('wakeSpinner');
const wakeTitle = document.getElementById('wakeTitle');
const wakeDesc = document.getElementById('wakeDesc');
const wakeBtn = document.getElementById('wakeBtn');
const fab = document.getElementById('dockFab');
const fabIcon = document.getElementById('fabIcon');
const fabDot = document.getElementById('fabDot');
const liveImeSink = document.getElementById('liveImeSink');
const panelBackdrop = document.getElementById('panelBackdrop');
const panel = document.getElementById('dockPanel');
const sheetGrabber = document.getElementById('sheetGrabber');
const dockHeader = document.getElementById('dockHeader');
const panelCloseBtn = document.getElementById('panelCloseBtn');
const statusDot = document.getElementById('statusDot');
const modeBadge = document.getElementById('modeBadge');
const idleInfo = document.getElementById('idleInfo');
const toggleLockBtn = document.getElementById('toggleLockBtn');
const fitScreenBtn = document.getElementById('fitScreenBtn');
const audioToggleBtn = document.getElementById('audioToggleBtn');
const micToggleBtn = document.getElementById('micToggleBtn');
const camToggleBtn = document.getElementById('camToggleBtn');
const typeForm = document.getElementById('typeForm');
const typeInput = document.getElementById('typeInput');
const pasteClipboardBtn = document.getElementById('pasteClipboardBtn');
const uploadFileBtn = document.getElementById('uploadFileBtn');
const uploadFileInput = document.getElementById('uploadFileInput');
const uploadProgressMeta = document.getElementById('uploadProgressMeta');
const toggleFilesBtn = document.getElementById('toggleFilesBtn');
const filesCountEl = document.getElementById('filesCount');
const filesDrawer = document.getElementById('filesDrawer');
const tabsCountEl = document.getElementById('tabsCount');
const tabsList = document.getElementById('tabsList');
const panelKeyboardBtn = document.getElementById('panelKeyboardBtn');
const toggleTouchModePanelBtn = document.getElementById('toggleTouchModePanelBtn');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const edgeHint = document.getElementById('edgeHint');
const toastEl = document.getElementById('toast');

const isEmbedded = window !== window.top;
if (isEmbedded) document.body.classList.add('is-embedded');

const isTouchDevice = Boolean(
  window.matchMedia?.('(pointer: coarse)')?.matches
  || (navigator.maxTouchPoints || 0) > 0
  || window.innerWidth <= 760
);
if (isTouchDevice) {
  document.body.classList.add('is-touch');
  lockPillText.textContent = '旁观中';
}

// Default locked (watch-only) so entering never disturbs AI automation or other open devices' resolution
let screenLocked = true;
let streamAwake = false;
let currentAllowRemoteResize = false;
let lastStreamDims = { w: 0, h: 0 };
let lastStreamLayout = null;
let lastActiveViewers = 1;
let mediaState = { audio: true, microphone: false, webcam: false };
let pendingMediaEnable = { microphone: false, webcam: false };
let oneShotResizeTimer = null;
let fitOnLoad = null;
let fitTimer = null;
let controlRequest = 0;

let nativeTouchMode = isTouchDevice;
let fabTucked = false;
let fabHovered = false;
let fabDragging = false;
let fabSuppressClickUntil = 0;
let autoTuckTimer = null;
let toastTimer = null;

// --- Direct Live Mobile Keyboard + CDP Editable Hit-Test Cache ---
const IME_SENTINEL = '\u200B';
const LIVE_KEYSYMS = { Backspace: 65288, Enter: 65293, Tab: 65289, Escape: 65307 };
let imeComposing = false;
let imeActive = false;
let lastBackspaceAt = 0;
let cachedEditables = { topOffset: 112, rects: [], activeEditable: false, activeHint: null, activeRect: null, fetchedAt: 0 };
let imePanY = 0;
let imeTargetRect = null;
let lastMobileTapY = null;
let imeBaseHeight = 0;
let imePanTimers = [];
let imeEmbeddedBottom = null;

function setImePanY(px) {
  if (!isTouchDevice) return;
  const next = Math.max(0, Math.round(Number(px) || 0));
  if (next === imePanY) return;
  imePanY = next;
  frame.style.transform = next > 0 ? 'translate3d(0, -' + next + 'px, 0)' : '';
}

function clearImePanTimers() {
  for (const t of imePanTimers) clearTimeout(t);
  imePanTimers = [];
}

function updateImeViewportPan() {
  if (!isTouchDevice) return;
  const vv = window.visualViewport;
  const innerH = window.innerHeight || 0;
  const vvH = vv ? vv.height : innerH;
  const vvTop = vv ? vv.offsetTop : 0;
  if (!imeBaseHeight || (vvH >= innerH - 40 && innerH > 0)) {
    imeBaseHeight = Math.max(innerH, vvH);
  }
  const fullH = Math.max(innerH, imeBaseHeight);
  const visibleBottom = Math.min(vvTop + vvH, imeEmbeddedBottom ?? Infinity);
  const kbH = Math.max(0, fullH - vvH, innerH - visibleBottom);
  if ((imeEmbeddedBottom === null && kbH < 80) || !imeActive || screenLocked || panel.classList.contains('open')) {
    if (kbH < 80 && innerH > 0) imeBaseHeight = Math.max(innerH, vvH);
    setImePanY(0);
    return;
  }
  let targetBottom = 0;
  if (imeTargetRect && Number.isFinite(imeTargetRect.y)) {
    const h = Math.min(180, Math.max(36, Number(imeTargetRect.h) || 48));
    targetBottom = imeTargetRect.y + h + 24;
  } else if (lastMobileTapY !== null) {
    targetBottom = lastMobileTapY + 48;
  }
  if (targetBottom > visibleBottom) {
    setImePanY(Math.min(targetBottom - visibleBottom, kbH));
  } else {
    setImePanY(0);
  }
}

function scheduleImeViewportPan() {
  if (!isTouchDevice) return;
  clearImePanTimers();
  updateImeViewportPan();
  imePanTimers.push(setTimeout(updateImeViewportPan, 140));
  imePanTimers.push(setTimeout(updateImeViewportPan, 340));
}

${embeddedViewport}
if (isTouchDevice) {
  observeEmbeddedViewport(bottom => {
    imeEmbeddedBottom = bottom;
    if (bottom !== null && panel.classList.contains('open')) keepInputVisible(panel, typeInput);
    updateImeViewportPan();
  });
}
if (isTouchDevice && window.visualViewport) {
  window.visualViewport.addEventListener('resize', updateImeViewportPan);
  window.visualViewport.addEventListener('scroll', updateImeViewportPan);
}
if (isTouchDevice) {
  window.addEventListener('orientationchange', () => {
    imeBaseHeight = 0;
    clearImePanTimers();
    setImePanY(0);
  });
}
let editablesFetchTimer = null;
let editablesInFlight = false;

function resetImeSink() {
  if (imeComposing) return;
  try {
    liveImeSink.value = IME_SENTINEL;
    liveImeSink.setSelectionRange(1, 1);
  } catch {}
}

function sendLiveText(text) {
  if (!text) return;
  try {
    const wi = frame.contentWindow?.webrtcInput;
    if (wi && typeof wi._typeText === 'function') {
      wi._typeText(text);
      return;
    }
  } catch {}
  void api('/_cb/api/cdp/type', { method: 'POST', body: JSON.stringify({ text }) }).catch(() => {});
}

function sendLiveKey(keyName) {
  const sym = LIVE_KEYSYMS[keyName];
  try {
    const wi = frame.contentWindow?.webrtcInput;
    if (sym && wi && typeof wi.send === 'function') {
      wi.send('kd,' + sym);
      wi.send('ku,' + sym);
      return;
    }
  } catch {}
  void api('/_cb/api/cdp/key', { method: 'POST', body: JSON.stringify({ key: keyName }) }).catch(() => {});
}

function openDirectKeyboard(hint = null) {
  if (screenLocked) return;
  try {
    liveImeSink.inputMode = (hint && hint.inputMode) || 'text';
    liveImeSink.enterKeyHint = (hint && hint.enterKeyHint) || 'done';
  } catch {}
  imeComposing = false;
  resetImeSink();
  panel.classList.remove('open');
  panelBackdrop.classList.remove('open');
  fab.classList.remove('open');
  clearAutoTuckTimer();
  imeActive = true;
  if (isTouchDevice) {
    if (hint && hint.omnibox) {
      imeTargetRect = { y: 40, h: 44, omnibox: true };
    } else if (hint && Number.isFinite(hint.y)) {
      imeTargetRect = { y: hint.y, h: hint.h || 48 };
    } else if (cachedEditables.activeRect && Number.isFinite(cachedEditables.activeRect.y)) {
      imeTargetRect = cachedEditables.activeRect;
    } else if (lastMobileTapY !== null) {
      imeTargetRect = { y: Math.max(0, lastMobileTapY - 24), h: 48 };
    }
    scheduleImeViewportPan();
  }
  try {
    liveImeSink.focus({ preventScroll: true });
    liveImeSink.setSelectionRange(1, 1);
  } catch {}
}

function closeDirectKeyboard() {
  imeActive = false;
  imeComposing = false;
  imeTargetRect = null;
  clearImePanTimers();
  setImePanY(0);
  try {
    if (document.activeElement === liveImeSink) liveImeSink.blur();
  } catch {}
}

function findEditableHit(x, y) {
  const vw = window.innerWidth || 390;
  const topOff = Math.max(72, Math.min(220, Number(cachedEditables.topOffset) || 112));
  if (y >= 38 && y <= Math.min(90, topOff - 4) && x >= 60 && x <= vw - 60) {
    return { inputMode: 'url', enterKeyHint: 'go', omnibox: true };
  }
  const pad = 10;
  for (const r of cachedEditables.rects || []) {
    if (x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad) {
      return r;
    }
  }
  return null;
}

async function refreshEditablesNow(autoFocusIfNewlyEditable = false) {
  if (!isTouchDevice || screenLocked || editablesInFlight || !frame.classList.contains('ready')) return;
  editablesInFlight = true;
  try {
    const data = await api('/_cb/api/cdp/editables');
    if (data && data.ok) {
      cachedEditables = {
        topOffset: Number(data.topOffset) || cachedEditables.topOffset || 112,
        rects: Array.isArray(data.rects) ? data.rects : [],
        activeEditable: Boolean(data.activeEditable),
        activeHint: data.activeHint || null,
        activeRect: data.activeRect && Number.isFinite(data.activeRect.y) ? data.activeRect : null,
        fetchedAt: Date.now(),
      };
      if (autoFocusIfNewlyEditable && !screenLocked && cachedEditables.activeEditable && !imeActive && !panel.classList.contains('open')) {
        openDirectKeyboard(cachedEditables.activeRect ? { ...(cachedEditables.activeHint || {}), ...cachedEditables.activeRect } : cachedEditables.activeHint);
      } else if (isTouchDevice && imeActive && cachedEditables.activeRect && !(imeTargetRect && imeTargetRect.omnibox)) {
        imeTargetRect = cachedEditables.activeRect;
        updateImeViewportPan();
      }
    }
  } catch {} finally {
    editablesInFlight = false;
  }
}

function scheduleEditablesRefresh(delayMs = 300, autoFocusIfNewlyEditable = false) {
  if (!isTouchDevice || screenLocked) return;
  if (editablesFetchTimer !== null) clearTimeout(editablesFetchTimer);
  editablesFetchTimer = setTimeout(() => {
    editablesFetchTimer = null;
    void refreshEditablesNow(autoFocusIfNewlyEditable);
  }, delayMs);
}

liveImeSink.addEventListener('compositionstart', () => { imeComposing = true; });
liveImeSink.addEventListener('compositionend', () => {
  imeComposing = false;
  const committed = String(liveImeSink.value || '').replace(/\u200B/g, '');
  resetImeSink();
  if (committed) sendLiveText(committed);
});
liveImeSink.addEventListener('beforeinput', (e) => {
  if (imeComposing || e.isComposing) return;
  if (e.inputType === 'deleteContentBackward') {
    e.preventDefault();
    lastBackspaceAt = performance.now();
    sendLiveKey('Backspace');
    resetImeSink();
  } else if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') {
    e.preventDefault();
    sendLiveKey('Enter');
    resetImeSink();
  }
});
liveImeSink.addEventListener('input', (e) => {
  if (imeComposing || e.isComposing) return;
  const raw = String(liveImeSink.value || '');
  if (raw === '') {
    if (performance.now() - lastBackspaceAt > 40) {
      lastBackspaceAt = performance.now();
      sendLiveKey('Backspace');
    }
    resetImeSink();
    return;
  }
  const committed = raw.replace(/\u200B/g, '');
  resetImeSink();
  if (committed) sendLiveText(committed);
});
liveImeSink.addEventListener('keydown', (e) => {
  if (imeComposing || e.isComposing || e.keyCode === 229) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    sendLiveKey('Enter');
    resetImeSink();
  } else if (e.key === 'Backspace') {
    if (performance.now() - lastBackspaceAt > 40 && liveImeSink.value === IME_SENTINEL) {
      e.preventDefault();
      lastBackspaceAt = performance.now();
      sendLiveKey('Backspace');
      resetImeSink();
    }
  } else if (e.key === 'Tab') {
    e.preventDefault();
    sendLiveKey('Tab');
  } else if (e.key === 'Escape') {
    e.preventDefault();
    sendLiveKey('Escape');
    closeDirectKeyboard();
  }
});
liveImeSink.addEventListener('blur', () => {
  imeActive = false;
  imeComposing = false;
  imeTargetRect = null;
  clearImePanTimers();
  setImePanY(0);
  scheduleAutoTuck();
});

// --- Saved magnetic edge position ---
const DOCK_POS_KEY = 'cb_dock_pos_v1';
let dockPos = { side: 'right', yRatio: 0.72 };
try {
  const saved = JSON.parse(localStorage.getItem(DOCK_POS_KEY) || 'null');
  if (saved && (saved.side === 'left' || saved.side === 'right') && Number.isFinite(saved.yRatio)) {
    dockPos = { side: saved.side, yRatio: Math.min(0.92, Math.max(0.08, saved.yRatio)) };
  }
} catch {}

function saveDockPos() {
  try { localStorage.setItem(DOCK_POS_KEY, JSON.stringify(dockPos)); } catch {}
}

function isDockedInPill() {
  return streamAwake && screenLocked && !fabDragging;
}

function getFabDimensions(tucked) {
  if (!tucked) return { w: 38, h: 38, inset: 12 };
  const narrow = isTouchDevice || window.innerWidth <= 760;
  return { w: narrow ? 36 : 34, h: narrow ? 36 : 34, inset: 12 };
}

function syncStageCaption() {
  const showLockUi = streamAwake && screenLocked && !panel.classList.contains('open');
  const hasLetterboxGap = lastStreamLayout
    ? (lastStreamLayout.ch - lastStreamLayout.rh >= 120)
    : (isTouchDevice && window.innerHeight > window.innerWidth * 1.25);
  stageCaption.classList.toggle('visible', Boolean(showLockUi && hasLetterboxGap));
}

function applyFabPosition() {
  if (fabDragging) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const docked = isDockedInPill();
  fab.classList.toggle('docked-pill', docked);
  if (docked) {
    fab.classList.remove('tucked', 'side-left', 'side-right');
    const bottomPx = parseFloat(getComputedStyle(lockPill).bottom) || 18;
    const pillW = lockPill.offsetWidth || (isTouchDevice ? 226 : 264);
    const pillH = lockPill.offsetHeight || 44;
    const slotSize = 34;
    const left = Math.round(vw / 2 + pillW / 2 - slotSize - 5);
    const top = Math.round(vh - bottomPx - pillH + (pillH - slotSize) / 2);
    fab.style.left = Math.max(8, left) + 'px';
    fab.style.top = Math.max(8, top) + 'px';
    positionDockPanel();
    return;
  }
  const { w, h, inset } = getFabDimensions(fabTucked);
  const minY = 56;
  const maxY = Math.max(minY, vh - h - 18);
  const top = Math.round(Math.min(maxY, Math.max(minY, dockPos.yRatio * vh - h / 2)));
  const left = dockPos.side === 'left' ? inset : Math.max(0, vw - w - inset);
  fab.classList.toggle('tucked', fabTucked);
  fab.classList.toggle('side-left', dockPos.side === 'left');
  fab.classList.toggle('side-right', dockPos.side === 'right');
  fab.style.left = left + 'px';
  fab.style.top = top + 'px';
  positionDockPanel();
}

function positionDockPanel() {
  if (window.innerWidth <= 760 || isTouchDevice) {
    panel.classList.remove('centered-pop');
    panel.style.left = '';
    panel.style.right = '';
    panel.style.top = '';
    panel.style.bottom = '';
    return;
  }
  if (isDockedInPill()) {
    panel.classList.add('centered-pop');
    panel.style.left = '';
    panel.style.right = '';
    panel.style.top = '';
    panel.style.bottom = '';
    return;
  }
  panel.classList.remove('centered-pop');
  const vh = window.innerHeight;
  const panelH = Math.min(Math.round(vh * 0.82), 560);
  const fabTop = parseFloat(fab.style.top) || Math.round(dockPos.yRatio * vh);
  const top = Math.round(Math.min(Math.max(14, vh - panelH - 14), Math.max(14, fabTop - panelH + 38)));
  panel.style.top = top + 'px';
  panel.style.bottom = 'auto';
  if (dockPos.side === 'left') {
    panel.style.left = '60px';
    panel.style.right = 'auto';
  } else {
    panel.style.right = '60px';
    panel.style.left = 'auto';
  }
}

function clearAutoTuckTimer() {
  if (autoTuckTimer !== null) {
    clearTimeout(autoTuckTimer);
    autoTuckTimer = null;
  }
}

function scheduleAutoTuck(delayMs) {
  clearAutoTuckTimer();
  if (panel.classList.contains('open') || imeActive || fabDragging || fabHovered) return;
  const wait = typeof delayMs === 'number' ? delayMs : (isTouchDevice ? 3800 : 3200);
  autoTuckTimer = setTimeout(() => {
    autoTuckTimer = null;
    if (panel.classList.contains('open') || imeActive || fabDragging || fabHovered) return;
    fabTucked = true;
    syncChromeControls();
  }, wait);
}

function tuckNow() {
  clearAutoTuckTimer();
  if (panel.classList.contains('open')) return;
  fabTucked = true;
  syncChromeControls();
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.style.display = 'none'; }, 2200);
}

function showTapRipple(x, y, rightClick = false) {
  const r = document.createElement('div');
  r.className = rightClick ? 'tap-ripple right-click' : 'tap-ripple';
  r.style.left = x + 'px';
  r.style.top = (y - imePanY) + 'px';
  document.body.appendChild(r);
  setTimeout(() => r.remove(), 260);
}

function renderMediaButtons() {
  const setTile = (btn, on, iconOn, iconOff) => {
    btn.classList.toggle('on', Boolean(on));
    btn.setAttribute('aria-pressed', String(Boolean(on)));
    const ic = btn.querySelector('.m-ic');
    if (ic) ic.innerHTML = on ? iconOn : iconOff;
  };
  setTile(audioToggleBtn, mediaState.audio, ICONS.volumeOn, ICONS.volumeOff);
  setTile(micToggleBtn, mediaState.microphone, ICONS.micOn, ICONS.micOff);
  setTile(camToggleBtn, mediaState.webcam, ICONS.camOn, ICONS.camOff);
}

function syncFullscreenLabel() {
  const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  fullscreenBtn.innerHTML = (isFs ? ICONS.compress : ICONS.expand) + '<span>' + (isFs ? '退出全屏' : '全屏') + '</span>';
}
document.addEventListener('fullscreenchange', syncFullscreenLabel);
document.addEventListener('webkitfullscreenchange', syncFullscreenLabel);

function syncChromeControls() {
  const showLockUi = streamAwake && screenLocked;
  lockShield.classList.toggle('active', showLockUi);
  lockPill.classList.toggle('visible', showLockUi);

  fab.style.display = streamAwake ? 'grid' : 'none';
  fabIcon.innerHTML = ICONS.sliders;
  fabDot.classList.toggle('active-control', streamAwake && !screenLocked);
  statusDot.classList.toggle('active-control', streamAwake && !screenLocked);
  modeBadge.textContent = screenLocked ? '旁观中' : '已接管';
  modeBadge.classList.toggle('unlocked', !screenLocked);

  if (screenLocked) {
    toggleLockBtn.innerHTML = ICONS.hand + '<span>接管操作</span>';
    toggleLockBtn.className = 'mini-btn primary';
  } else {
    toggleLockBtn.innerHTML = ICONS.lock + '<span>锁定旁观</span>';
    toggleLockBtn.className = 'mini-btn amber';
  }

  toggleTouchModePanelBtn.innerHTML = (nativeTouchMode ? ICONS.touch : ICONS.drag)
    + '<span>' + (nativeTouchMode ? '触屏滚动' : '拖拽框选') + '</span>';
  renderMediaButtons();
  syncFullscreenLabel();
  applyFabPosition();
  syncStageCaption();
}
syncChromeControls();
scheduleAutoTuck();
window.addEventListener('resize', () => { applyFabPosition(); syncStageCaption(); });

// Listen for stream dims & media toggle status forwarded from cbShellBoot inside the same-origin iframe
window.addEventListener('message', (ev) => {
  if (ev.origin !== window.location.origin || !ev.data || typeof ev.data !== 'object') return;
  const d = ev.data;
  if (d.type === 'cbStreamDims' && d.w > 0 && d.h > 0) {
    lastStreamDims = { w: Number(d.w), h: Number(d.h) };
    return;
  }
  if (d.type === 'cbStreamLayout' && d.ch > 0) {
    lastStreamLayout = { rw: Number(d.rw), rh: Number(d.rh), cw: Number(d.cw), ch: Number(d.ch) };
    syncStageCaption();
    return;
  }
  if (d.type === 'cbMediaStatus') {
    if (!screenLocked && typeof d.audio === 'boolean') mediaState.audio = d.audio;
    if (typeof d.microphone === 'boolean') mediaState.microphone = d.microphone;
    if (typeof d.webcam === 'boolean') mediaState.webcam = d.webcam;
    renderMediaButtons();
    if (!screenLocked && (pendingMediaEnable.microphone || pendingMediaEnable.webcam)) {
      const wantMic = pendingMediaEnable.microphone;
      const wantCam = pendingMediaEnable.webcam;
      pendingMediaEnable = { microphone: false, webcam: false };
      setTimeout(() => {
        if (wantMic) sendPipelineToggle('microphone', true);
        if (wantCam) sendPipelineToggle('webcam', true);
      }, 280);
    }
  }
});

async function api(path, opts = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  if (res.status === 401) {
    location.replace('/_cb/login');
    throw new Error('未登录');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
  return data;
}

async function navAction(action) {
  try {
    const res = await api('/_cb/api/cdp/nav', { method: 'POST', body: JSON.stringify({ action }) });
    if (action === 'back') showToast(res.navigated ? '已后退' : '已在最前页');
    else if (action === 'forward') showToast(res.navigated ? '已前进' : '已在最新页');
  } catch (err) {
    showToast(err.message);
  }
}

function sendPipelineToggle(pipeline, enabled) {
  try {
    const win = frame.contentWindow;
    if (!win) return false;
    win.postMessage({ type: 'pipelineControl', pipeline, enabled: Boolean(enabled) }, window.location.origin);
    return true;
  } catch {
    return false;
  }
}

function applyAudioMuteState(enabled) {
  mediaState.audio = Boolean(enabled);
  try { frame.contentWindow?.__cbSetLocalAudioMuted?.(!mediaState.audio); } catch {}
  if (!screenLocked) {
    sendPipelineToggle('audio', mediaState.audio);
  }
  renderMediaButtons();
}

// A takeover is an explicit fit. Passive viewers use local scaling only.
// Limit a phone or shared display to the initial fit so keyboard and
// subsequent window resizes cannot keep changing the shared desktop.
function cancelStreamFit() {
  clearTimeout(fitTimer);
  clearTimeout(oneShotResizeTimer);
  fitTimer = oneShotResizeTimer = null;
  fitOnLoad = null;
}

function preferLocalScale() {
  currentAllowRemoteResize = false;
  const win = frame.contentWindow;
  if (win) {
    win.__cbAllowRemoteResize = false;
    win.__cbRefitLocalCanvas?.();
  }
}

function useMobileScale() {
  return isTouchDevice && Math.min(innerWidth, innerHeight) <= 820;
}

function fitCurrentStream(once, manual = false) {
  cancelStreamFit();
  const win = frame.contentWindow;
  const doc = frame.contentDocument;
  if (!win || !doc || screenLocked || !streamAwake) return;
  const stillCurrent = () => !screenLocked && streamAwake && frame.contentDocument === doc;
  const prev = lastStreamDims;
  let retryCount = 0;
  const apply = () => {
    fitTimer = null;
    if (!stillCurrent()) return;
    currentAllowRemoteResize = true;
    win.__cbAllowRemoteResize = true;
    win.__cbResizeSent = false;
    if (useMobileScale()) {
      win.postMessage({ type: 'setUseCssScaling', value: true, persist: false }, location.origin);
    }
    win.postMessage({ type: 'resetResolutionToWindow' }, location.origin);
    oneShotResizeTimer = setTimeout(() => {
      oneShotResizeTimer = null;
      if (!stillCurrent()) return;
      // On slow mobile links, Selkies may still be establishing its WebSocket;
      // retry once the socket opens rather than locking out the resize early.
      const dims = win.__cbStreamDims || {};
      const matched = dims.w > 0 && Math.abs(dims.w - win.innerWidth) <= 6 && Math.abs(dims.h - win.innerHeight) <= 6;
      if (!manual && !win.__cbResizeSent && !matched && retryCount < 3) {
        retryCount += 1;
        apply();
        return;
      }
      // Keep the existing manual retry for a stream ignoring the command.
      if (manual && prev.w > 0 && prev.w === lastStreamDims.w && prev.h === lastStreamDims.h
          && Math.abs(lastStreamDims.w - innerWidth) > 120) {
        mountStream({ locked: false, allowRemoteResize: true, oneShotResize: once });
        return;
      }
      if (once || lastActiveViewers > 1) preferLocalScale();
    }, manual ? 1400 : 2000);
  };
  // Wait for both Selkies input and an active WebSocket before triggering
  // one-shot takeover resize so slow mobile handshakes never miss the window.
  if (manual) { apply(); return; }
  const deadline = performance.now() + 15000;
  const waitForInput = () => {
    if (!stillCurrent()) return;
    if ((win.webrtcInput && win.__cbWsReady) || performance.now() >= deadline) fitTimer = setTimeout(apply, 120);
    else fitTimer = setTimeout(waitForInput, 100);
  };
  waitForInput();
}

function mountStream({ locked = true, allowRemoteResize = false, oneShotResize = false } = {}) {
  controlRequest++;
  cancelStreamFit();
  screenLocked = Boolean(locked);
  currentAllowRemoteResize = Boolean(!screenLocked && allowRemoteResize);
  streamAwake = true;
  if (screenLocked) {
    closeDirectKeyboard();
    mediaState.microphone = false;
    mediaState.webcam = false;
    frame.setAttribute('tabindex', '-1');
    try { frame.blur(); } catch {}
  } else {
    lastStreamLayout = null;
    frame.removeAttribute('tabindex');
  }
  overlay.classList.add('hidden');
  statusDot.classList.remove('sleep');
  fabDot.classList.remove('sleep');

  const params = new URLSearchParams();
  params.set('raw', '1');
  params.set('cb_shell', '1');
  params.set('cb_resize', currentAllowRemoteResize ? '1' : '0');
  if (currentAllowRemoteResize && useMobileScale()) params.set('cb_fit', 'css');
  params.set('cb_muted', mediaState.audio ? '0' : '1');
  params.set('t', String(Date.now()));
  const hash = screenLocked ? '#shared' : '';
  frame.src = '/?' + params.toString() + hash;
  if (currentAllowRemoteResize) fitOnLoad = { src: frame.src, once: oneShotResize };
  frame.classList.add('ready');
  syncChromeControls();
  scheduleAutoTuck();
}

async function setLocked(nextLocked, { mediaOnly = false } = {}) {
  if (nextLocked) {
    pendingMediaEnable = { microphone: false, webcam: false };
    mountStream({ locked: true });
    showToast('已锁定画面（旁观模式 · 不干扰 AI）');
    return;
  }
  const request = ++controlRequest;
  // On touch devices the resize is always one-shot. No need to wait for
  // the viewer count. Only a confirmed solo desktop may keep auto-sizing.
  let soloDesktop = false;
  if (!isTouchDevice && !mediaOnly) {
    try {
      const st = await api('/_cb/api/status', { signal: AbortSignal.timeout(1800) });
      if (request !== controlRequest) return;
      if (typeof st.activeViewers === 'number') lastActiveViewers = st.activeViewers;
      soloDesktop = st.activeViewers === 1;
    } catch {}
  }
  if (request !== controlRequest || !streamAwake) return;
  mountStream({ locked: false, allowRemoteResize: !mediaOnly, oneShotResize: !soloDesktop });
  if (!mediaOnly) showToast(lastActiveViewers > 1 ? '已接管 · 多端共享，正在适配本机' : '已接管，正在适配本机');
}

function fitRemoteToLocal() {
  togglePanel(false);
  if (screenLocked) {
    void setLocked(false);
    return;
  }
  if (fitOnLoad && frame.contentDocument?.readyState !== 'complete') {
    showToast('正在连接并适配本机…');
    return;
  }
  fitCurrentStream(isTouchDevice || lastActiveViewers !== 1, true);
  showToast('正在适配当前设备屏幕…');
}

// --- Near-Native Mobile Touch Engine attached directly to Selkies same-origin iframe ---
let detachTouchEngine = null;

function installNativeTouchEngine() {
  if (detachTouchEngine) {
    try { detachTouchEngine(); } catch {}
    detachTouchEngine = null;
  }
  let win;
  let doc;
  try {
    win = frame.contentWindow;
    doc = frame.contentDocument;
  } catch {
    return;
  }
  if (!win || !doc) return;

  try { win.__cbSetLocalAudioMuted?.(!mediaState.audio); } catch {}
  if (!screenLocked && !mediaState.audio) {
    setTimeout(() => { sendPipelineToggle('audio', false); }, 500);
  }

  let mode = 'idle';
  let primaryId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let startTime = 0;
  let lastMoveTime = 0;
  let vx = 0;
  let vy = 0;
  let edgeSide = null;
  let edgeDx = 0;
  let longPressTimer = null;
  let longPressDone = false;
  let momentumRaf = null;
  let lastMomentumT = 0;
  let pinchDist = 0;
  let lastPinchZoomDist = 0;
  let cursorPositionedForScroll = false;

  const getWi = () => win.webrtcInput || null;

  function isStreamSurface(target) {
    if (!target || target.nodeType !== 1) return false;
    const wi = getWi();
    if (wi && target === wi.element) return true;
    if (target.id === 'overlayInput' || target.id === 'stream' || target.id === 'videoCanvas' || target.id === 'videoWorkerCanvas') return true;
    const tag = target.tagName;
    if (tag === 'CANVAS' || tag === 'VIDEO') return true;
    if (target.closest('button, input, select, textarea, a, [role="dialog"], [role="menu"], .sidebar')) return false;
    return Boolean(target.closest('.video-container'));
  }

  function hideFakeCursor(wi) {
    try {
      if (wi && wi.cursorDiv && !wi.use_browser_cursors) wi.cursorDiv.style.display = 'none';
    } catch {}
  }

  function sendSmoothScroll(wi, dx, dy) {
    if (!wi || (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05)) return;
    const scale = typeof wi._pointerScale === 'function' ? wi._pointerScale() : { x: 1, y: 1 };
    if (wi.fingerScroll && typeof wi.send === 'function') {
      const sx = (dx * (scale.x || 1)) / 16;
      const sy = (dy * (scale.y || 1)) / 16;
      wi.send('sf,' + sx.toFixed(3) + ',' + sy.toFixed(3));
    } else if (typeof wi._mouseWheel === 'function') {
      wi._mouseWheel({ deltaX: dx, deltaY: dy, deltaMode: 0 });
    }
  }

  function endSmoothScroll(wi) {
    try {
      if (wi && wi.fingerScroll && typeof wi.send === 'function') wi.send('sfe');
    } catch {}
  }

  function stopMomentum(sendEnd = true) {
    if (momentumRaf !== null) {
      cancelAnimationFrame(momentumRaf);
      momentumRaf = null;
      if (sendEnd) endSmoothScroll(getWi());
    }
  }

  function clearLongPress() {
    if (longPressTimer !== null) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  }

  function hideEdgeHint() { edgeHint.style.display = 'none'; }

  function updateEdgeHint(side, dist) {
    edgeHint.style.display = 'grid';
    edgeHint.textContent = side === 'left' ? '‹' : '›';
    const progress = Math.min(1, Math.abs(dist) / 72);
    edgeHint.style.opacity = String(0.35 + progress * 0.65);
    if (side === 'left') {
      edgeHint.style.left = Math.round(6 + progress * 24) + 'px';
      edgeHint.style.right = 'auto';
    } else {
      edgeHint.style.right = Math.round(6 + progress * 24) + 'px';
      edgeHint.style.left = 'auto';
    }
  }

  function startMomentum(wi) {
    stopMomentum(false);
    lastMomentumT = performance.now();
    function step(now) {
      const dt = Math.min(34, Math.max(4, now - lastMomentumT));
      lastMomentumT = now;
      const decay = Math.pow(0.935, dt / 16.67);
      vx *= decay;
      vy *= decay;
      if (Math.hypot(vx, vy) < 0.035) {
        momentumRaf = null;
        endSmoothScroll(wi);
        return;
      }
      sendSmoothScroll(wi, vx * dt, vy * dt);
      momentumRaf = requestAnimationFrame(step);
    }
    momentumRaf = requestAnimationFrame(step);
  }

  function onTouchStart(e) {
    if (screenLocked || !nativeTouchMode) return;
    const wi = getWi();
    if (!wi || !isStreamSurface(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    stopMomentum(true);
    clearLongPress();
    hideEdgeHint();
    hideFakeCursor(wi);

    const touches = e.touches;
    if (touches.length === 2) {
      mode = 'pinch';
      primaryId = null;
      const a = touches[0];
      const b = touches[1];
      pinchDist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
      lastPinchZoomDist = pinchDist;
      wi._calculateTouchCoordinates({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 });
      wi._sendMouseState();
      return;
    }

    if (touches.length !== 1) {
      mode = 'idle';
      primaryId = null;
      return;
    }

    const t = touches[0];
    primaryId = t.identifier;
    startX = lastX = t.clientX;
    startY = lastY = t.clientY;
    startTime = lastMoveTime = performance.now();
    vx = 0;
    vy = 0;
    edgeDx = 0;
    longPressDone = false;
    cursorPositionedForScroll = false;
    mode = 'idle';
    const vw = win.innerWidth || window.innerWidth;
    edgeSide = startX <= 22 ? 'left' : (startX >= vw - 22 ? 'right' : null);

    longPressTimer = setTimeout(() => {
      longPressTimer = null;
      if (mode !== 'idle' || primaryId !== t.identifier) return;
      longPressDone = true;
      mode = 'longpress';
      wi._calculateTouchCoordinates({ clientX: startX, clientY: startY });
      wi.buttonMask |= 4;
      wi._sendMouseState();
      setTimeout(() => {
        if (wi.buttonMask & 4) {
          wi.buttonMask &= ~4;
          wi._sendMouseState();
        }
      }, 50);
      showTapRipple(startX, startY, true);
      navigator.vibrate?.(15);
    }, 480);
  }

  function onTouchMove(e) {
    if (screenLocked || !nativeTouchMode) return;
    const wi = getWi();
    if (!wi || !isStreamSurface(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    const touches = e.touches;
    if (mode === 'pinch' && touches.length === 2) {
      const a = touches[0];
      const b = touches[1];
      const curDist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
      if (lastPinchZoomDist > 10 && typeof wi._sendZoomNotches === 'function') {
        const ratio = curDist / lastPinchZoomDist;
        if (ratio >= 1.08) {
          wi._calculateTouchCoordinates({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 });
          wi._sendZoomNotches(1);
          lastPinchZoomDist = curDist;
        } else if (ratio <= 0.92) {
          wi._calculateTouchCoordinates({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 });
          wi._sendZoomNotches(-1);
          lastPinchZoomDist = curDist;
        }
      }
      return;
    }

    if (primaryId === null || mode === 'longpress') return;
    let t = null;
    for (let i = 0; i < touches.length; i++) {
      if (touches[i].identifier === primaryId) { t = touches[i]; break; }
    }
    if (!t) return;

    const totalDx = t.clientX - startX;
    const totalDy = t.clientY - startY;
    const dist = Math.hypot(totalDx, totalDy);

    if (mode === 'idle' && dist > 8) {
      clearLongPress();
      if (panel.classList.contains('open')) togglePanel(false);
      if (edgeSide && ((edgeSide === 'left' && totalDx > 16) || (edgeSide === 'right' && totalDx < -16)) && Math.abs(totalDx) > Math.abs(totalDy) * 1.45) {
        mode = 'edge';
      } else {
        mode = 'scroll';
        if (imeActive) closeDirectKeyboard();
        if (isTouchDevice && !fabTucked) tuckNow();
      }
    }

    if (mode === 'edge') {
      edgeDx = totalDx;
      updateEdgeHint(edgeSide, edgeDx);
      return;
    }

    if (mode === 'scroll') {
      const now = performance.now();
      const dt = Math.max(4, now - lastMoveTime);
      const stepDx = -(t.clientX - lastX);
      const stepDy = -(t.clientY - lastY);
      lastX = t.clientX;
      lastY = t.clientY;
      lastMoveTime = now;

      if (!cursorPositionedForScroll) {
        cursorPositionedForScroll = true;
        wi._calculateTouchCoordinates({ clientX: startX, clientY: startY });
        wi.buttonMask &= ~1;
        wi._sendMouseState();
      }
      sendSmoothScroll(wi, stepDx, stepDy);
      vx = 0.65 * (stepDx / dt) + 0.35 * vx;
      vy = 0.65 * (stepDy / dt) + 0.35 * vy;
    }
  }

  function onTouchEnd(e) {
    if (screenLocked || !nativeTouchMode) return;
    const wi = getWi();
    if (!wi || !isStreamSurface(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    clearLongPress();
    hideEdgeHint();

    if (mode === 'pinch') {
      if (e.touches.length === 0) mode = 'idle';
      return;
    }

    let ended = null;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === primaryId) { ended = e.changedTouches[i]; break; }
    }
    if (!ended) return;

    const now = performance.now();
    if (mode === 'edge') {
      const triggered = (edgeSide === 'left' && edgeDx >= 62) || (edgeSide === 'right' && edgeDx <= -62);
      if (triggered) {
        navigator.vibrate?.(10);
        void navAction(edgeSide === 'left' ? 'back' : 'forward');
      }
    } else if (mode === 'scroll') {
      const stale = now - lastMoveTime > 95;
      if (wi.fingerScroll) {
        if (stale) {
          try { wi.send('sf,0.000,0.000'); } catch {}
        }
        endSmoothScroll(wi);
      } else if (!stale && Math.hypot(vx, vy) > 0.14) {
        startMomentum(wi);
      } else {
        endSmoothScroll(wi);
      }
      scheduleEditablesRefresh(360, false);
    } else if (mode === 'idle' && !longPressDone) {
      const elapsed = now - startTime;
      const moved = Math.hypot(ended.clientX - startX, ended.clientY - startY);
      if (elapsed < 450 && moved <= 10) {
        wi._calculateTouchCoordinates({ clientX: ended.clientX, clientY: ended.clientY });
        wi.buttonMask &= ~1;
        wi._sendMouseState();
        wi.buttonMask |= 1;
        wi._sendMouseState();
        setTimeout(() => {
          wi.buttonMask &= ~1;
          wi._sendMouseState();
        }, 28);
        lastMobileTapY = ended.clientY;
        showTapRipple(ended.clientX, ended.clientY, false);
        const hit = findEditableHit(ended.clientX, ended.clientY);
        if (hit) {
          openDirectKeyboard(hit);
          scheduleEditablesRefresh(320, false);
        } else {
          if (imeActive) closeDirectKeyboard();
          scheduleEditablesRefresh(140, true);
        }
      }
    }

    primaryId = null;
    mode = 'idle';
  }

  function onTouchPointerBlock(e) {
    if (screenLocked || !nativeTouchMode || e.pointerType !== 'touch') return;
    if (!isStreamSurface(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  function onStreamPointerDismiss() {
    if (panel.classList.contains('open')) togglePanel(false);
  }

  const opts = { capture: true, passive: false };
  win.addEventListener('pointerdown', onStreamPointerDismiss, true);
  win.addEventListener('touchstart', onTouchStart, opts);
  win.addEventListener('touchmove', onTouchMove, opts);
  win.addEventListener('touchend', onTouchEnd, opts);
  win.addEventListener('touchcancel', onTouchEnd, opts);
  win.addEventListener('pointerdown', onTouchPointerBlock, opts);
  win.addEventListener('pointermove', onTouchPointerBlock, opts);
  win.addEventListener('pointerup', onTouchPointerBlock, opts);
  win.addEventListener('pointercancel', onTouchPointerBlock, opts);

  detachTouchEngine = () => {
    stopMomentum(true);
    clearLongPress();
    hideEdgeHint();
    win.removeEventListener('touchstart', onTouchStart, opts);
    win.removeEventListener('touchmove', onTouchMove, opts);
    win.removeEventListener('touchend', onTouchEnd, opts);
    win.removeEventListener('touchcancel', onTouchEnd, opts);
    win.removeEventListener('pointerdown', onTouchPointerBlock, opts);
    win.removeEventListener('pointermove', onTouchPointerBlock, opts);
    win.removeEventListener('pointerup', onTouchPointerBlock, opts);
    win.removeEventListener('pointercancel', onTouchPointerBlock, opts);
    win.removeEventListener('pointerdown', onStreamPointerDismiss, true);
  };
}

frame.addEventListener('load', () => {
  if (frame.classList.contains('ready')) {
    if (fitOnLoad && frame.contentDocument?.URL === fitOnLoad.src) fitCurrentStream(fitOnLoad.once);
    installNativeTouchEngine();
    if (!screenLocked) {
      scheduleEditablesRefresh(900, false);
      setTimeout(() => { void refreshEditablesNow(false); }, 2500);
    }
  }
});

function showSleeping(title, desc) {
  controlRequest++;
  cancelStreamFit();
  streamAwake = false;
  closeDirectKeyboard();
  frame.classList.remove('ready');
  frame.removeAttribute('src');
  overlay.classList.remove('hidden');
  wakeSpinner.style.display = 'none';
  wakeTitle.textContent = title || '云端浏览器已休眠';
  wakeDesc.textContent = desc || '当前内存占用 0 MB，点击下方按钮 3–6 秒即可恢复上次所有标签页与登录态。';
  wakeBtn.style.display = 'inline-block';
  wakeBtn.disabled = false;
  statusDot.classList.add('sleep');
  fabDot.classList.add('sleep');
  syncChromeControls();
}

async function ensureAwake() {
  overlay.classList.remove('hidden');
  wakeSpinner.style.display = 'block';
  wakeBtn.style.display = 'none';
  wakeTitle.textContent = '正在唤醒云端浏览器…';
  wakeDesc.textContent = '正在启动持久化 Google Chrome 与高清串流，进入后默认锁定防干扰 AI…';
  try {
    await api('/_cb/api/wake', { method: 'POST', body: '{}' });
    mountStream({ locked: true, allowRemoteResize: false });
    void refreshStatus();
  } catch (err) {
    showSleeping('唤醒失败', err.message || '请稍后重试');
  }
}

async function refreshStatus() {
  try {
    const st = await api('/_cb/api/status');
    statusDot.classList.toggle('sleep', !st.running);
    fabDot.classList.toggle('sleep', !st.running);
    if (typeof st.activeViewers === 'number') lastActiveViewers = st.activeViewers;
    if (st.running && typeof st.idleRemainingSec === 'number') {
      const mins = Math.max(1, Math.ceil(st.idleRemainingSec / 60));
      idleInfo.textContent = '空闲 ' + mins + 'm';
    } else if (!st.running) {
      idleInfo.textContent = '已休眠';
    }
  } catch {}
}

function formatBytes(n) {
  const num = Number(n) || 0;
  if (num < 1024) return num + ' B';
  if (num < 1024 * 1024) return (num / 1024).toFixed(1) + ' KB';
  if (num < 1024 * 1024 * 1024) return (num / (1024 * 1024)).toFixed(1) + ' MB';
  return (num / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
}

async function refreshFiles() {
  try {
    const data = await api('/_cb/api/files');
    const files = Array.isArray(data.files) ? data.files : [];
    filesCountEl.textContent = String(files.length);
    filesDrawer.replaceChildren();
    if (!files.length) {
      const empty = document.createElement('div');
      empty.className = 'dock-meta';
      empty.style.padding = '6px 4px';
      empty.textContent = '云端 Downloads / Desktop 暂无文件';
      filesDrawer.appendChild(empty);
      return;
    }
    for (const f of files) {
      const row = document.createElement('div');
      row.className = 'file-item';
      const ic = document.createElement('span');
      ic.className = 'file-ic';
      ic.innerHTML = ICONS.file;
      const link = document.createElement('a');
      link.className = 'file-link';
      link.href = '/_cb/api/files/download?area=' + encodeURIComponent(f.area) + '&name=' + encodeURIComponent(f.name);
      link.download = f.name;
      const nm = document.createElement('span');
      nm.className = 'file-name';
      nm.textContent = f.name;
      const sub = document.createElement('span');
      sub.className = 'file-sub';
      sub.textContent = formatBytes(f.size) + ' · ' + f.area;
      link.append(nm, sub);
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'item-del';
      del.innerHTML = ICONS.close;
      del.title = '删除云端文件';
      del.addEventListener('click', async () => {
        try {
          await api('/_cb/api/files/delete', { method: 'POST', body: JSON.stringify({ area: f.area, name: f.name }) });
          showToast('已删除 ' + f.name);
          void refreshFiles();
        } catch (err) { showToast(err.message); }
      });
      row.append(ic, link, del);
      filesDrawer.appendChild(row);
    }
  } catch {
    filesCountEl.textContent = '0';
  }
}

function uploadOneFile(file) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/_cb/api/files/upload?name=' + encodeURIComponent(file.name), true);
    xhr.withCredentials = true;
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const pct = Math.min(100, Math.round((ev.loaded / ev.total) * 100));
        uploadProgressMeta.textContent = '上传中 ' + pct + '%';
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { resolve(JSON.parse(xhr.responseText || '{}')); } catch { resolve({ ok: true }); }
      } else {
        let msg = '上传失败 (' + xhr.status + ')';
        try { const d = JSON.parse(xhr.responseText || '{}'); if (d.error) msg = d.error; } catch {}
        reject(new Error(msg));
      }
    };
    xhr.onerror = () => reject(new Error('网络错误，上传失败'));
    xhr.send(file);
  });
}

async function refreshTabs() {
  tabsList.innerHTML = '<div class="dock-meta" style="padding:6px 4px">正在读取标签页…</div>';
  try {
    const data = await api('/_cb/api/cdp/tabs');
    const tabs = data.tabs || [];
    tabsCountEl.textContent = String(tabs.length);
    tabsList.replaceChildren();
    if (!tabs.length) {
      tabsList.innerHTML = '<div class="dock-meta" style="padding:6px 4px">暂无标签页</div>';
      return;
    }
    for (const t of tabs) {
      const row = document.createElement('div');
      row.className = 'tab-item';
      const ic = document.createElement('span');
      ic.className = 'tab-ic';
      ic.innerHTML = ICONS.globe;
      const main = document.createElement('button');
      main.type = 'button';
      main.className = 'tab-main';
      const title = document.createElement('span');
      title.className = 'tab-title';
      title.textContent = t.title || '(无标题)';
      const url = document.createElement('span');
      url.className = 'tab-url';
      url.textContent = t.url || '';
      main.append(title, url);
      main.addEventListener('click', async () => {
        try {
          await api('/_cb/api/cdp/activate', { method: 'POST', body: JSON.stringify({ id: t.id }) });
          showToast('已切换标签页');
          togglePanel(false);
        } catch (err) { showToast(err.message); }
      });
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'item-del';
      closeBtn.innerHTML = ICONS.close;
      closeBtn.title = '关闭标签页';
      closeBtn.addEventListener('click', async () => {
        try {
          await api('/_cb/api/cdp/close', { method: 'POST', body: JSON.stringify({ id: t.id }) });
          void refreshTabs();
        } catch (err) { showToast(err.message); }
      });
      row.append(ic, main, closeBtn);
      tabsList.appendChild(row);
    }
  } catch (err) {
    tabsList.innerHTML = '<div class="dock-meta" style="padding:6px 4px">读取失败：' + (err.message || '') + '</div>';
  }
}

function togglePanel(force) {
  const next = typeof force === 'boolean' ? force : !panel.classList.contains('open');
  if (next) {
    fabTucked = false;
    clearAutoTuckTimer();
  }
  panel.style.transform = '';
  panel.classList.toggle('open', next);
  panelBackdrop.classList.toggle('open', next);
  fab.classList.toggle('open', next);
  fab.setAttribute('aria-expanded', String(next));
  applyFabPosition();
  syncStageCaption();
  if (next) {
    void refreshStatus();
    void refreshTabs();
    void refreshFiles();
  } else {
    scheduleAutoTuck();
  }
}

panelBackdrop.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  togglePanel(false);
});
panelCloseBtn.addEventListener('click', () => { togglePanel(false); });

// Native mobile sheet swipe-down-to-dismiss on grabber / header
(function initSheetSwipeDismiss() {
  let activeId = null;
  let startY = 0;
  let lastDy = 0;
  function onDown(e) {
    if (!isTouchDevice && window.innerWidth > 760) return;
    if (e.target.closest('button')) return;
    activeId = e.pointerId;
    startY = e.clientY;
    lastDy = 0;
    try { e.currentTarget.setPointerCapture(activeId); } catch {}
  }
  function onMove(e) {
    if (e.pointerId !== activeId) return;
    const dy = Math.max(0, e.clientY - startY);
    lastDy = dy;
    if (dy > 4) panel.style.transform = 'translateY(' + Math.round(dy) + 'px)';
  }
  function onEnd(e) {
    if (e.pointerId !== activeId) return;
    activeId = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    if (lastDy >= 64) {
      togglePanel(false);
    } else {
      panel.style.transform = '';
    }
  }
  for (const el of [sheetGrabber, dockHeader]) {
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onEnd);
    el.addEventListener('pointercancel', onEnd);
  }
})();

function toggleTouchMode() {
  nativeTouchMode = !nativeTouchMode;
  syncChromeControls();
  scheduleAutoTuck();
  showToast(nativeTouchMode ? '已切换：触屏滚动' : '已切换：拖拽框选');
}

// --- Shield click feedback while locked ---
lockShield.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (panel.classList.contains('open')) {
    togglePanel(false);
    return;
  }
  if (mediaState.audio) {
    try { frame.contentWindow?.__cbSetLocalAudioMuted?.(false); } catch {}
  }
  lockPill.classList.remove('pulse');
  void lockPill.offsetWidth;
  lockPill.classList.add('pulse');
  showToast('画面已锁定（防干扰 AI）· 点击「接管操作」解锁');
});

takeoverPillBtn.addEventListener('click', () => { void setLocked(false); });
toggleLockBtn.addEventListener('click', () => {
  togglePanel(false);
  void setLocked(!screenLocked);
});
fitScreenBtn.addEventListener('click', fitRemoteToLocal);

// --- Integrated Media Toggles (Audio, Microphone, Webcam) ---
audioToggleBtn.addEventListener('click', () => {
  const next = !mediaState.audio;
  applyAudioMuteState(next);
  showToast(next ? '已开启网页声音' : '已静音');
});

micToggleBtn.addEventListener('click', () => {
  const next = !mediaState.microphone;
  if (screenLocked && next) {
    pendingMediaEnable.microphone = true;
    togglePanel(false);
    void setLocked(false, { mediaOnly: true });
    showToast('已自动接管并开启麦克风…');
    return;
  }
  sendPipelineToggle('microphone', next);
  showToast(next ? '正在请求本机麦克风权限…' : '已关闭麦克风');
});

camToggleBtn.addEventListener('click', () => {
  const next = !mediaState.webcam;
  if (screenLocked && next) {
    pendingMediaEnable.webcam = true;
    togglePanel(false);
    void setLocked(false, { mediaOnly: true });
    showToast('已自动接管并开启摄像头…');
    return;
  }
  sendPipelineToggle('webcam', next);
  showToast(next ? '正在请求本机摄像头权限…' : '已关闭摄像头');
});

// --- File Upload & Download Drawer ---
uploadFileBtn.addEventListener('click', () => {
  uploadFileInput.value = '';
  uploadFileInput.click();
});
uploadFileInput.addEventListener('change', async () => {
  const files = Array.from(uploadFileInput.files || []);
  if (!files.length) return;
  uploadFileBtn.disabled = true;
  let uploaded = 0;
  try {
    for (const f of files) {
      uploadProgressMeta.textContent = '上传 ' + f.name + '…';
      await uploadOneFile(f);
      uploaded += 1;
    }
    showToast('已上传 ' + uploaded + ' 个文件到云端 Downloads');
    filesDrawer.classList.add('open');
    await refreshFiles();
  } catch (err) {
    showToast(err.message || '上传失败');
  } finally {
    uploadFileBtn.disabled = false;
    uploadProgressMeta.textContent = '';
    uploadFileInput.value = '';
  }
});
toggleFilesBtn.addEventListener('click', () => {
  const willOpen = !filesDrawer.classList.contains('open');
  filesDrawer.classList.toggle('open', willOpen);
  if (willOpen) void refreshFiles();
});

// --- Native Fullscreen Toggle ---
fullscreenBtn.addEventListener('click', async () => {
  const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  try {
    if (isFs) {
      await (document.exitFullscreen?.() || document.webkitExitFullscreen?.());
    } else if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else if (document.documentElement.webkitRequestFullscreen) {
      await document.documentElement.webkitRequestFullscreen();
    } else {
      showToast('当前浏览器不支持网页全屏（iOS 可添加到主屏幕）');
      return;
    }
    togglePanel(false);
  } catch {
    showToast('全屏切换受限（电脑可按 F11 / iOS 添加到主屏幕）');
  }
});

// --- Desktop hover summon + universal mouse/touch magnetic drag for #dockFab ---
fab.addEventListener('pointerenter', (e) => {
  if (e.pointerType === 'touch') return;
  fabHovered = true;
  clearAutoTuckTimer();
  if (fabTucked) {
    fabTucked = false;
    applyFabPosition();
  }
});
fab.addEventListener('pointerleave', (e) => {
  if (e.pointerType === 'touch') return;
  fabHovered = false;
  if (!panel.classList.contains('open') && !fabDragging) scheduleAutoTuck(2200);
});

(function initFabDrag() {
  let activeId = null;
  let startX = 0;
  let startY = 0;
  let origLeft = 0;
  let origTop = 0;
  let moved = false;

  fab.addEventListener('pointerdown', (e) => {
    if ((e.button && e.button !== 0) || isDockedInPill()) return;
    activeId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    const rect = fab.getBoundingClientRect();
    origLeft = rect.left;
    origTop = rect.top;
    moved = false;
    clearAutoTuckTimer();
    try { fab.setPointerCapture(activeId); } catch {}
  });

  fab.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activeId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!moved && Math.hypot(dx, dy) >= 7) {
      moved = true;
      fabDragging = true;
      fabTucked = false;
      fab.classList.remove('tucked');
      fab.classList.add('dragging');
      origLeft = Math.min(window.innerWidth - 42, Math.max(0, e.clientX - 21));
      origTop = Math.min(window.innerHeight - 42, Math.max(0, e.clientY - 21));
      startX = e.clientX;
      startY = e.clientY;
    }
    if (!moved) return;
    const nextLeft = Math.min(window.innerWidth - 42, Math.max(0, origLeft + (e.clientX - startX)));
    const nextTop = Math.min(window.innerHeight - 42, Math.max(48, origTop + (e.clientY - startY)));
    fab.style.left = Math.round(nextLeft) + 'px';
    fab.style.top = Math.round(nextTop) + 'px';
  });

  function finishDrag(e) {
    if (e.pointerId !== activeId) return;
    activeId = null;
    try { fab.releasePointerCapture(e.pointerId); } catch {}
    if (!moved) return;
    fabDragging = false;
    fab.classList.remove('dragging');
    fabSuppressClickUntil = Date.now() + 320;
    const rect = fab.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    dockPos.side = cx < window.innerWidth / 2 ? 'left' : 'right';
    dockPos.yRatio = Math.min(0.92, Math.max(0.08, cy / Math.max(1, window.innerHeight)));
    saveDockPos();
    fabTucked = false;
    applyFabPosition();
    scheduleAutoTuck(isTouchDevice ? 3000 : 3200);
  }

  fab.addEventListener('pointerup', finishDrag);
  fab.addEventListener('pointercancel', finishDrag);
})();

fab.addEventListener('click', () => {
  if (Date.now() < fabSuppressClickUntil) return;
  if (fabTucked) {
    fabTucked = false;
    applyFabPosition();
  }
  togglePanel();
});
toggleTouchModePanelBtn.addEventListener('click', toggleTouchMode);
panelKeyboardBtn.addEventListener('click', () => {
  if (screenLocked) {
    togglePanel(false);
    showToast('请先点击「接管操作」解锁后再输入');
    return;
  }
  openDirectKeyboard(cachedEditables.activeRect ? { ...(cachedEditables.activeHint || {}), ...cachedEditables.activeRect } : cachedEditables.activeHint);
  scheduleEditablesRefresh(180, false);
});

wakeBtn.addEventListener('click', () => { void ensureAwake(); });

document.getElementById('sleepBtn').addEventListener('click', async () => {
  try {
    togglePanel(false);
    showToast('正在休眠并保存登录态…');
    await api('/_cb/api/sleep', { method: 'POST', body: '{}' });
    showSleeping('已进入休眠', 'Chrome 已优雅保存数据并释放全部内存，下次打开自动唤醒。');
  } catch (err) { showToast(err.message); }
});
document.getElementById('logoutBtn').addEventListener('click', async () => {
  try { await api('/_cb/api/logout', { method: 'POST', body: '{}' }); } catch {}
  location.replace('/_cb/login');
});

typeForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = typeInput.value;
  if (!text) return;
  try {
    await api('/_cb/api/cdp/type', { method: 'POST', body: JSON.stringify({ text }) });
    typeInput.value = '';
    showToast('已输入到远端光标');
  } catch (err) { showToast(err.message); }
});

pasteClipboardBtn.addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (!text) { showToast('剪贴板为空'); return; }
    await api('/_cb/api/cdp/type', { method: 'POST', body: JSON.stringify({ text }) });
    showToast('已粘贴到远端光标');
  } catch {
    showToast('请长按输入框粘贴后点发送');
    typeInput.focus();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && panel.classList.contains('open')) {
    togglePanel(false);
  }
});

setInterval(() => {
  if (document.visibilityState === 'visible' && frame.classList.contains('ready')) {
    void refreshStatus();
  }
}, 45_000);

void ensureAwake();
</script>
</body>
</html>`;
}

function escapeHtml(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
