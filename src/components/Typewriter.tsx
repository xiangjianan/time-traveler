import { useEffect, useRef, useState } from 'react'

interface TypewriterProps {
  text: string
  className?: string
}

/**
 * 打字机叙事：逐字揭示剧情，点击可立即显示全文。
 * 正文按空行（\n\n）拆分为多个自然段，每段首行缩进 2em，读起来更像小说。
 */
export default function Typewriter({ text, className }: TypewriterProps) {
  const [shown, setShown] = useState(0)
  const doneRef = useRef(false)
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    doneRef.current = false
    if (reduced) {
      setShown(text.length)
      return
    }
    setShown(0)
    const timer = window.setInterval(() => {
      setShown((n) => {
        if (doneRef.current) return text.length
        const next = n + 2
        if (next >= text.length) {
          window.clearInterval(timer)
          doneRef.current = true
          return text.length
        }
        return next
      })
    }, 24)
    return () => window.clearInterval(timer)
  }, [text, reduced])

  const skip = () => {
    doneRef.current = true
    setShown(text.length)
  }

  const finished = shown >= text.length
  const paragraphs = text
    .slice(0, shown)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
  const cursor = !finished ? <span className="animate-pulse text-amber-300">▌</span> : null
  const paragraphClass = `${className ?? ''} indent-[2em]`

  return (
    <div
      onClick={skip}
      title={finished ? undefined : '点击显示全文'}
      style={{ cursor: finished ? 'default' : 'pointer' }}
    >
      {paragraphs.length === 0 ? (
        <p className={paragraphClass}>{cursor}</p>
      ) : (
        paragraphs.map((p, i) => (
          <p key={i} className={`${paragraphClass}${i > 0 ? ' mt-4' : ''}`}>
            {p}
            {i === paragraphs.length - 1 ? cursor : null}
          </p>
        ))
      )}
    </div>
  )
}
