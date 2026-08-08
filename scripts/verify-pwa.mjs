// 构建后运行：node scripts/verify-pwa.mjs
// 校验 dist/ 中 manifest、Service Worker、图标产物与关键字段。
import { existsSync, readFileSync } from 'node:fs'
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
