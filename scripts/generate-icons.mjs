// 由 public/icon.svg 母版一键生成各尺寸图标 + favicon。
// 渲染用 sharp（librsvg/resvg，忠实渲染渐变与 paint-server，规避 ImageMagick MSVG 丢色）。
// favicon.ico 仅用 magick 做 PNG→ICO 打包。运行：node scripts/generate-icons.mjs
import sharp from 'sharp'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const src = resolve(root, 'public/icon.svg')
const out = (name) => resolve(root, 'public', name)
const svgBuffer = readFileSync(src)

// 母版为 512×512；高 density 保证矢量锯齿最小
const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['icon-512-maskable.png', 512], // 母版已满铺底 + 主体居中，直接复用
  ['apple-touch-icon.png', 180],
  ['favicon-32.png', 32],
]

for (const [name, size] of targets) {
  await sharp(svgBuffer, { density: 384 })
    .resize(size, size)
    .png()
    .toFile(out(name))
  console.log(`✓ ${name} (${size}x${size})`)
}

// favicon.ico：用 sharp 渲染的 PNG 打包多尺寸（magick 处理 PNG 无渲染问题）
execFileSync('magick', [out('favicon-32.png'), '-define', 'icon:auto-resize=16,32,48', out('favicon.ico')], { stdio: 'inherit' })
console.log('✓ favicon.ico (16,32,48)')
