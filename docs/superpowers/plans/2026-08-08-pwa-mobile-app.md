# PWA 化 + 手机应用图标 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把「时空旅人」网页改造成可安装 PWA（手机「添加到主屏幕」即为 App），并生成匹配应用气质的「时空沙漏·漩涡」金色图标。

**Architecture:** 用 `vite-plugin-pwa` 自动生成 manifest + Workbox Service Worker（`injectRegister: 'auto'`，不改 `src`）；离线时 `/api/story` 直连失败 → 应用既有本地故事引擎兜底。图标用纯矢量 `icon.svg` 作母版，经 ImageMagick 栅格化为各尺寸 PNG + favicon。`@vitejs/plugin-basic-ssl` 提供 dev HTTPS 以满足 iOS 安装/注册 SW 的强制要求。

**Tech Stack:** Vite 7, React 19, TypeScript, vite-plugin-pwa, @vitejs/plugin-basic-ssl, ImageMagick (`magick`).

> **Git 说明：** 遵循用户全局规则「未要求不提交」。本计划含建议性 commit 步骤，但执行时会与用户确认是否提交；如不提交，跳过 commit 步骤即可。

---

## 文件结构

| 文件 | 责任 | 动作 |
|---|---|---|
| `package.json` | 依赖清单 | 修改（+2 devDeps） |
| `public/icon.svg` | 图标矢量母版 | 新建 |
| `public/icon-{192,512,512-maskable}.png` `public/apple-touch-icon.png` `public/favicon-32.png` `public/favicon.ico` | 栅格化图标产物 | 新建（脚本生成） |
| `scripts/generate-icons.mjs` | 一键由母版重生所有图标 | 新建 |
| `scripts/verify-pwa.mjs` | 构建产物 PWA 校验（自动化测试） | 新建 |
| `vite.config.ts` | 接入 PWA + HTTPS 插件 | 修改 |
| `index.html` | PWA meta 标签 | 修改 |

---

### Task 1: 安装依赖

**Files:**
- Modify: `package.json` (devDependencies)

- [ ] **Step 1: 安装 vite-plugin-pwa 与 @vitejs/plugin-basic-ssl**

Run:
```bash
npm install -D vite-plugin-pwa @vitejs/plugin-basic-ssl
```
Expected: 两个包写入 `package.json` 的 `devDependencies`，`package-lock.json` 更新，无报错。

- [ ] **Step 2: 验证版本已写入**

Run:
```bash
node -e "const p=require('./package.json').devDependencies; console.log('pwa:', p['vite-plugin-pwa'], '| ssl:', p['@vitejs/plugin-basic-ssl'])"
```
Expected: 打印两个版本号，均非 undefined。

- [ ] **Step 3（可选 commit）**

```bash
git add package.json package-lock.json
git commit -m "chore: add vite-plugin-pwa and basic-ssl devDeps"
```

---

### Task 2: 创建图标矢量母版

**Files:**
- Create: `public/icon.svg`

设计：深黑满铺底 + 环境金色径向光晕 + 金色沙漏（两块板 + 玻璃bowtie轮廓）+ 顶部金沙堆 + 细落沙流 + 底部漩涡螺旋。**纯矢量、无 SVG filter**（光晕靠 radialGradient），保证 ImageMagick 栅格化稳定。主体在中心 80% 安全区内 → 同图可直接作 maskable。

- [ ] **Step 1: 写入母版 SVG**

创建 `public/icon.svg`，完整内容：

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.55"/>
      <stop offset="45%" stop-color="#f59e0b" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#0a0a0f" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fde68a"/>
      <stop offset="50%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#fbbf24" stop-opacity="0.03"/>
    </linearGradient>
  </defs>

  <rect width="512" height="512" fill="#0a0a0f"/>
  <circle cx="256" cy="256" r="230" fill="url(#glow)"/>

  <!-- 沙漏玻璃轮廓（bowtie） -->
  <path d="M188 120 L324 120 L268 256 L324 392 L188 392 L244 256 Z"
        fill="url(#glass)" stroke="url(#gold)" stroke-width="9" stroke-linejoin="round"/>

  <!-- 上下夹板 -->
  <rect x="170" y="104" width="172" height="20" rx="6" fill="url(#gold)"/>
  <rect x="170" y="388" width="172" height="20" rx="6" fill="url(#gold)"/>

  <!-- 顶部金沙堆 -->
  <path d="M204 132 L308 132 L264 244 Z" fill="url(#gold)"/>
  <!-- 落沙细流 -->
  <path d="M256 256 Q250 300 256 340" fill="none" stroke="url(#gold)" stroke-width="5" stroke-linecap="round"/>
  <!-- 底部漩涡螺旋 -->
  <path d="M256 332 A 16 16 0 1 1 240 348 A 11 11 0 1 0 264 354 A 6 6 0 1 1 252 358"
        fill="none" stroke="url(#gold)" stroke-width="5" stroke-linecap="round"/>
</svg>
```

- [ ] **Step 2: 目测母版**

Run（macOS 预览）:
```bash
open public/icon.svg
```
Expected: 预览打开，可见深黑底金色沙漏 + 漩涡。若观感不佳，调整 path/渐变后重看（属设计微调，正常迭代）。

---

### Task 3: 由母版生成栅格图标

**Files:**
- Create: `scripts/generate-icons.mjs`
- Create: `public/icon-192.png`, `public/icon-512.png`, `public/icon-512-maskable.png`, `public/apple-touch-icon.png`, `public/favicon-32.png`, `public/favicon.ico`

- [ ] **Step 1: 写入生成脚本**

创建 `scripts/generate-icons.mjs`：

```js
// 由 public/icon.svg 母版一键生成各尺寸图标 + favicon。
// 依赖：ImageMagick (`magick`)。运行：node scripts/generate-icons.mjs
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = resolve(root, 'public/icon.svg')
const out = (name) => resolve(root, 'public', name)

const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['icon-512-maskable.png', 512], // 母版已满铺底 + 主体居中，直接复用
  ['apple-touch-icon.png', 180],
  ['favicon-32.png', 32],
]

for (const [name, size] of targets) {
  execFileSync('magick', [src, '-resize', `${size}x${size}`, out(name)], { stdio: 'inherit' })
  console.log(`✓ ${name} (${size}x${size})`)
}

// favicon.ico：多尺寸打包
execFileSync('magick', [src, '-define', 'icon:auto-resize=16,32,48', out('favicon.ico')], { stdio: 'inherit' })
console.log('✓ favicon.ico (16,32,48)')
```

- [ ] **Step 2: 运行脚本生成图标**

Run:
```bash
node scripts/generate-icons.mjs
```
Expected: 依次打印 6 行 `✓ …`，无报错；`public/` 下出现对应文件。

- [ ] **Step 3: 验证产物尺寸正确**

Run:
```bash
for f in public/icon-192.png public/icon-512.png public/icon-512-maskable.png public/apple-touch-icon.png public/favicon-32.png; do
  magick identify -format "%f: %wx%h\n" "$f"
done
```
Expected:
```
public/icon-192.png: 192x192
public/icon-512.png: 512x512
public/icon-512-maskable.png: 512x512
public/apple-touch-icon.png: 180x180
public/favicon-32.png: 32x32
```

- [ ] **Step 4: 目测 512 大图**

Run:
```bash
open public/icon-512.png
```
Expected: 清晰的金色沙漏漩涡图标。若锯齿/比例异常，回到 Task 2 调整母版后重跑 Task 3。

---

### Task 4: 编写 PWA 构建产物校验脚本（先写测试 = RED）

**Files:**
- Create: `scripts/verify-pwa.mjs`

此脚本是本特性的自动化测试。在 manifest 配置之前运行必然失败（RED），配置后通过（GREEN）。

- [ ] **Step 1: 写入校验脚本**

创建 `scripts/verify-pwa.mjs`：

```js
// 构建后运行：node scripts/verify-pwa.mjs
// 校验 dist/ 中 manifest、Service Worker、图标产物与关键字段。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const dist = join(process.cwd(), 'dist')
const errors = []
const assert = (cond, msg) => { if (!cond) errors.push(msg) }

assert(existsSync(dist), 'dist/ 目录不存在（请先 npm run build）')

const manifestPath = join(dist, 'manifest.webmanifest')
assert(existsSync(manifestPath), 'dist/manifest.webmanifest 缺失')
assert(existsSync(join(dist, 'sw.js')), 'dist/sw.js（Service Worker）缺失')

if (existsSync(manifestPath)) {
  const m = JSON.parse(readFileSync(manifestPath, 'utf8'))
  assert(m.name === '时空旅人 · 文字冒险', `manifest.name 不符：${m.name}`)
  assert(m.short_name === '时空旅人', `manifest.short_name 不符：${m.short_name}`)
  assert(m.display === 'standalone', 'manifest.display 应为 standalone')
  assert((m.theme_color || '').toLowerCase() === '#0a0a0f', `theme_color 不符：${m.theme_color}`)
  assert((m.background_color || '').toLowerCase() === '#0a0a0f', `background_color 不符：${m.background_color}`)

  const icons = m.icons || []
  const sizes = icons.map((i) => i.sizes).join(',')
  assert(/192/.test(sizes), 'manifest 缺少 192 图标')
  assert(/512/.test(sizes), 'manifest 缺少 512 图标')
  assert(icons.some((i) => (i.purpose || '').includes('maskable')), 'manifest 缺少 maskable 图标')

  for (const ic of icons) {
    const rel = ic.src.replace(/^\.?\//, '')
    assert(existsSync(join(dist, rel)), `dist 中缺少图标文件：${ic.src}`)
  }
}

if (errors.length) {
  console.error('❌ PWA 校验失败：\n - ' + errors.join('\n - '))
  process.exit(1)
}
console.log('✅ PWA 校验通过')
```

- [ ] **Step 2: 确认当前为 RED（构建并运行，应失败）**

Run:
```bash
npm run build && node scripts/verify-pwa.mjs
```
Expected: build 成功，但校验**失败**，报 `manifest.webmanifest 缺失` / `sw.js 缺失`（因为尚未配置 PWA 插件）。

---

### Task 5: 配置 vite-plugin-pwa + basicSsl（实现 = GREEN）

**Files:**
- Modify: `vite.config.ts`

- [ ] **Step 1: 改写 vite.config.ts，接入插件**

在文件顶部 import 区追加：
```ts
import { VitePWA } from 'vite-plugin-pwa'
import basicSsl from '@vitejs/plugin-basic-ssl'
```

把 `plugins` 数组由：
```ts
    plugins: [inspectAttr(), react(), storyApi()],
```
改为：
```ts
    plugins: [
      inspectAttr(),
      react(),
      storyApi(),
      basicSsl(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        includeAssets: ['favicon.ico', 'favicon-32.png', 'apple-touch-icon.png'],
        manifest: {
          name: '时空旅人 · 文字冒险',
          short_name: '时空旅人',
          description: '大模型驱动的历史穿越文字冒险',
          theme_color: '#0a0a0f',
          background_color: '#0a0a0f',
          display: 'standalone',
          orientation: 'portrait',
          lang: 'zh-CN',
          start_url: '/',
          scope: '/',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        devOptions: {
          enabled: true,
        },
      }),
    ],
```

- [ ] **Step 2: 重新构建并运行校验（应 GREEN）**

Run:
```bash
npm run build && node scripts/verify-pwa.mjs
```
Expected: build 成功，打印 `✅ PWA 校验通过`。

> 若 manifest 图标路径因 `base: './'` 解析异常（校验报图标文件缺失但 public 中存在），fallback：把 vite.config.ts 的 `base: './'` 改为 `base: '/'`（应用部署在根路径，Cloudflare Pages 与 dev 服务器均为根），再重新构建校验。

---

### Task 6: 补充 index.html 的 PWA meta 标签

**Files:**
- Modify: `index.html`

- [ ] **Step 1: 替换 `<head>` 内容**

把 `index.html` 的 `<head>` 由：
```html
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>时空旅人 · 文字冒险</title>
  </head>
```
改为：
```html
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>时空旅人 · 文字冒险</title>

    <!-- PWA / 移动端 -->
    <meta name="theme-color" content="#0a0a0f" />
    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="时空旅人" />
  </head>
```

> `rel="manifest"` 与 SW 注册脚本由 vite-plugin-pwa 在构建时自动注入，无需手写。

- [ ] **Step 2: 构建确认 index.html 已注入 manifest 链接**

Run:
```bash
npm run build && grep -o 'rel="manifest"' dist/index.html && grep -o 'registerSW\|/sw.js' dist/index.html
```
Expected: 打印 `rel="manifest"`，以及 `registerSW` 或 `/sw.js`（证明插件已注入）。

---

### Task 7: 全量构建校验（回归）

**Files:** 无（仅验证）

- [ ] **Step 1: 干净构建 + PWA 校验 + 类型检查**

Run:
```bash
rm -rf dist && npm run build && node scripts/verify-pwa.mjs
```
Expected: build 成功（tsc -b 无类型错误），打印 `✅ PWA 校验通过`。

- [ ] **Step 2: 确认 dist 产物清单**

Run:
```bash
ls dist | grep -E 'manifest|sw.js|icon-|apple-touch|favicon' | sort
```
Expected 包含：`manifest.webmanifest`、`sw.js`、`icon-192.png`、`icon-512.png`、`icon-512-maskable.png`、`apple-touch-icon.png`、`favicon.ico`、`favicon-32.png`。

- [ ] **Step 3（可选 commit）**

```bash
git add public/icon.svg public/*.png public/favicon.ico scripts/ vite.config.ts index.html
git commit -m "feat: convert app to installable PWA with time-hourglass icon"
```

---

### Task 8: 真机验证（HTTPS + 安装 + 离线）

**Files:** 无（仅验证）

> 前置：手机与电脑同一 WiFi；已加 `basicSsl()`，dev 服务器现为 HTTPS。

- [ ] **Step 1: 用 HTTPS + host 重启 dev 服务器**

先停掉当前后台 dev 实例，再启动：
```bash
npm run dev -- --host
```
Expected: 终端输出 `https://localhost:5173/` 与 `https://192.168.10.174:5173/`（注意是 **https**）。

- [ ] **Step 2: 手机访问并信任证书**

手机 Safari/Chrome 打开 `https://192.168.10.174:5173/`。
Expected: 首次提示「连接非私有连接」→ 详细信息 → 访问站点。页面正常加载，右上角引擎徽章可见。

- [ ] **Step 3: iOS Safari「添加到主屏幕」**

Safari 分享 → 添加到主屏幕。
Expected: 主屏出现金色沙漏图标，名称「时空旅人」；点开为无浏览器外壳的 standalone 全屏。

- [ ] **Step 4: 离线验证**

开启飞行模式后点开主屏图标。
Expected: 应用外壳加载（SW 缓存命中），新剧情因 `/api/story` 不可达而**自动回退本地故事引擎**，游戏继续、徽章显示本地引擎。

- [ ] **Step 5（可选）Lighthouse PWA 审计**

Chrome DevTools → Lighthouse → PWA。
Expected: Installable + PWA Optimized 全绿（或仅剩无关项）。

> **iOS 证书排查：** 若 Step 3 iOS 因自签名证书拒绝注册 SW（无法安装/离线失效），升级为 `mkcert`：`brew install mkcert && mkcert -install` 生成证书，手机安装 `mkcert` 根 CA 后再用其证书启动 dev。属已知 iOS 严格策略，按需启用。

---

## 完成定义 (Definition of Done)

- [ ] `npm run build` 成功且 `node scripts/verify-pwa.mjs` 通过。
- [ ] 手机可安装，主屏图标为金色沙漏漩涡。
- [ ] 离线可玩（本地引擎兜底）。
- [ ] `public/icon.svg` 母版与 `scripts/generate-icons.mjs` 留库，图标可一键重生。
