import { useEffect, useRef } from 'react'

/** 时光尘埃：全屏粒子星空背景，向上缓缓漂移并闪烁 */
export default function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let raf = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    interface Dot {
      x: number
      y: number
      s: number
      v: number
      drift: number
      o: number
      tw: number
      warm: boolean
    }
    let dots: Dot[] = []

    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.max(60, Math.floor((w * h) / 11000))
      dots = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        s: Math.random() < 0.15 ? 2 : 1,
        v: 0.06 + Math.random() * 0.25,
        drift: (Math.random() - 0.5) * 0.12,
        o: 0.15 + Math.random() * 0.6,
        tw: Math.random() * Math.PI * 2,
        warm: Math.random() < 0.3,
      }))
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      for (const d of dots) {
        const flicker = reduced ? 1 : 0.75 + 0.25 * Math.sin(t / 900 + d.tw)
        ctx.globalAlpha = d.o * flicker
        ctx.fillStyle = d.warm ? '#fbbf24' : '#c7d2fe'
        ctx.fillRect(d.x, d.y, d.s, d.s)
      }
      ctx.globalAlpha = 1
    }

    const tick = (t: number) => {
      for (const d of dots) {
        d.y -= d.v
        d.x += d.drift
        if (d.y < -2) {
          d.y = h + 2
          d.x = Math.random() * w
        }
        if (d.x < -2) d.x = w + 2
        if (d.x > w + 2) d.x = -2
      }
      draw(t)
      raf = requestAnimationFrame(tick)
    }

    resize()
    if (reduced) draw(0)
    else raf = requestAnimationFrame(tick)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full opacity-70"
    />
  )
}
