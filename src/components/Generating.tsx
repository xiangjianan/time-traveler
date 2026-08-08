import { useEffect, useState } from 'react'

/** 生成中循环展示的动态文案 */
const PHRASES = [
  '命运编织中',
  '时空正在重组',
  '正在创作中',
  '正在生成中',
  '历史正在改写',
  '可能性正在坍缩',
]

interface GeneratingProps {
  /** 循环切换间隔（毫秒），默认 5000 */
  interval?: number
}

/**
 * 生成中占位：一枚旋转的加载环 + 循环切换的动态文案，
 * 替代生成回合时的白屏，让玩家明确感知"故事正在被创作"。
 */
export default function Generating({ interval = 5000 }: GeneratingProps) {
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIdx((i) => (i + 1) % PHRASES.length)
    }, interval)
    return () => window.clearInterval(timer)
  }, [interval])

  return (
    <div className="flex min-h-[42vh] flex-col items-center justify-center gap-6 py-10">
      {/* 旋转加载环 */}
      <span className="relative inline-block h-12 w-12">
        <span className="absolute inset-0 rounded-full border-2 border-slate-700/70" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-amber-400 border-r-amber-400/30" />
      </span>

      {/* 动态文案：当前句淡入、其余淡出，1s 交叉过渡 */}
      <div className="relative h-6 w-full text-center">
        {PHRASES.map((p, i) => (
          <span
            key={p}
            className={`absolute inset-x-0 text-sm tracking-wide text-amber-200/90 transition-all duration-1000 ${
              i === idx ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
            }`}
          >
            {p}…
          </span>
        ))}
      </div>
    </div>
  )
}
