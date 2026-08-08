# 设计文档：PWA 化 + 手机应用图标

**日期：** 2026-08-08
**项目：** 时空旅人 · 文字冒险（Vite 7 + React 19 + TS + Tailwind）
**目标：** 把现有网页改造成可安装的 PWA（手机「添加到主屏幕」即为 App），并绘制匹配应用气质的手机图标。

## 背景

- 现状：无 manifest、无 Service Worker、无图标、`index.html` 仅有基础 viewport。
- 三层架构：浏览器 → `POST /api/story` → Vite 中间件（dev）/ Cloudflare Function（prod）→ 大模型。任何一步失败，前端**自动回退到内置本地故事引擎**，游戏不中断。
- 视觉气质：深黑底（`--background: 240 10% 3.9%` ≈ `#0a0a0f`）+ 金色光晕（`rgba(251,191,36,…)` ≈ `#fbbf24`）+ 宋体古典风（`font-song`）。

## 1. PWA 方案

**工具：** `vite-plugin-pwa`（Workbox 底层），作为 devDependency 引入。

- `injectRegister: 'auto'`：自动注入 SW 注册脚本，**无需改动 `src`**。
- `devOptions.enabled: true`：`npm run dev` 也能注册 SW，便于手机上直接验证。
- **离线策略**：预缓存应用外壳（HTML/JS/CSS/图标）；`/api/story` 走网络、不缓存。断网时请求失败 → 应用既有本地故事引擎兜底 → 游戏可继续。无需为 API 做特殊 SW 配置。

### manifest 关键字段

| 字段 | 值 |
|---|---|
| `name` / `short_name` | `时空旅人 · 文字冒险` / `时空旅人` |
| `description` | 大模型驱动的历史穿越文字冒险 |
| `theme_color` / `background_color` | `#0a0a0f` |
| `display` | `standalone` |
| `orientation` | `portrait` |
| `lang` | `zh-CN` |
| `start_url` / `scope` | `/`（注意 `vite.config.ts` 当前 `base: './'`，需确保 manifest 图标路径正确解析） |
| `icons` | 192 / 512 / 512(maskable) / 180(apple) / 32(favicon) |

### `index.html` 补充 meta

- `<meta name="theme-color" content="#0a0a0f">`
- `<link rel="apple-touch-icon" href="…180.png">`
- `<meta name="apple-mobile-web-app-capable" content="yes">`
- `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`
- `<meta name="apple-mobile-web-app-title" content="时空旅人">`
- viewport 增加 `viewport-fit=cover`（刘海屏适配）；保留缩放以照顾可访问性。

## 2. 移动端 HTTPS（为 iOS 安装测试）

- 引入 `@vitejs/plugin-basic-ssl`，给开发服务器自签名 HTTPS。
- 原因：iOS Safari 安装 PWA / 注册 SW 强制 HTTPS，且局域网 IP 不在 localhost 豁免范围内。
- 手机首访有一次证书信任提示。若 iOS 仍因自签名证书拒绝注册 SW，升级为 `mkcert`（往手机装本地 CA）——先按最简方案落地。

## 3. 图标设计

**概念（已确认）：** 时空沙漏·漩涡 —— 金色沙漏，落沙自中间收口旋入底部漩涡，深黑底。

- **母版：** `public/icon.svg`（512×512 矢量）。**纯矢量、不依赖字体**（规避栅格化字体渲染差异）。
- **光晕：** 用径向渐变 / 半透明叠层模拟，**不用 SVG filter**（`feGaussianBlur` 等），保证 ImageMagick `magick` 栅格化稳定可靠。
- **maskable 友好：** 主体限定在中心 80% 安全区，背景满铺整块，可直接复用为 maskable 图标。
- **配色：** 金色渐变 `#fbbf24 → #f59e0b`，底色 `#0a0a0f`。
- **栅格化：** 用 `magick` 由母版导出全部 PNG 尺寸 + favicon.ico；`icon.svg` 留库便于以后修改。

### 产出文件（位于 `public/`）

```
icon.svg                 # 母版矢量源
icon-192.png             # 192×192, purpose: any
icon-512.png             # 512×512, purpose: any
icon-512-maskable.png    # 512×512, purpose: maskable
apple-touch-icon.png     # 180×180
favicon-32.png           # 32×32
favicon.ico              # 浏览器标签
```

## 4. 改动文件清单

| 文件 | 改动 |
|---|---|
| `package.json` | +`vite-plugin-pwa`、`@vitejs/plugin-basic-ssl`（devDeps） |
| `vite.config.ts` | 接入 `VitePWA({...})` 与 `basicSsl()` 插件 |
| `index.html` | 补 PWA meta 标签 |
| `public/*` | 图标 + 源 SVG |
| `scripts/generate-icons.mjs`（可选） | 栅格化脚本，便于一键重生图标 |

## 5. 验证

1. `npm run build` 成功，`dist/` 含 `manifest.webmanifest` + `sw.js` + 图标。
2. `npm run dev`（HTTPS + `--host`）→ 手机访问、安装、主屏图标正确。
3. 断网：应用外壳仍可加载、故事回退本地引擎。
4. （可选）Lighthouse PWA 审计全过。

## 风险与备注

- **`base: './'` 与 PWA 路径**：相对 base 下 manifest 图标路径需验证；必要时插件显式指定。
- **iOS 自签名证书**：可能需手动信任，极端情况升级 `mkcert`。
- **不提交**：遵循全局规则，本设计文档暂不 commit，等用户明确要求。
