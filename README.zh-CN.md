# cloud-browser-mcp

[English](README.md) · [部署模板](deploy/cloud-browser) · [OAuth 网关](deploy/gateway)

浏览器自动化与人工操作共享同一个 Chrome 配置目录和标签页。Playwright
可以先打开页面，遇到登录、二次验证或人工确认时暂停。用户在手机或电脑打开
实时画面，点 **Take Over** 接管，完成后重新锁定，客户端即可在原标签页继续。
默认只读观看，减少多端操作与分辨率冲突。

- **按需唤醒**。默认连续 30 分钟没有观看者和活跃 CDP 流量时停止 Chrome 容器。
  此时浏览器容器占用 0 MB，轻量网关仍在运行。已有镜像时唤醒通常约 3–6 秒，
  实际耗时取决于磁盘和配置目录大小。登录状态、书签与 Cookie 持久化在挂载卷。
- **统一 MCP**。`browser_*` 提供 Playwright 交互，`devtools_*` 提供 Chrome
  DevTools 诊断。两者连接同一个回环 CDP 代理。工具发现无需唤醒 Chrome，
  DevTools 按需启动。
- **接口分离**。观看页、内部管理和 MCP 使用独立接口。只向受信任客户端提供访问权，
  原始 CDP、唤醒代理和管理端口均保留在本机回环网络。

## 独立验证

使用 Node.js 24 和 Python 3.12，键盘测试与观看页夹具已包含在仓库内。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm ci --ignore-scripts
npx playwright install --with-deps chromium
node --test
.venv/bin/python -m unittest discover -s tests -v
```

## 部署要点

1. 按 [环境变量样例](deploy/cloud-browser/env.example) 设置域名、密码派生值、会话密钥与内部令牌，文件权限设为 0600。
2. 配置 Docker 和持久卷，以独立系统账号运行统一 MCP。观看页使用 HTTPS
   反向代理。MCP 本地入口为 `http://127.0.0.1:18920/mcp`，自动唤醒入口为 `127.0.0.1:19222`。
3. 异地访问可配置 [OAuth 网关](deploy/gateway/config.example.json)，核对签发者、
   受众、用户范围与中继配置。[英文部署指南](README.md#deploy-on-a-linux-host) 列出了路径和服务单元。
4. 可选 [Auto-Cleaner](https://github.com/Shermanxwz/Auto-Cleaner) 插件支持
   `--dry-run` 预览。下载文件单独计算保留期，长期文件请先移入项目目录。
