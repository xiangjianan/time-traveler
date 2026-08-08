import { useCallback, useRef, useState } from 'react'
import type { HistoryEntry, LogEntry, StoryChoice, StoryRequest, StoryScene } from '../engine/types'
import { createOpening, continueStory, type LocalState } from '../engine/localEngine'
import { generateWithLLM } from '../engine/llm'

export type Phase = 'welcome' | 'ready' | 'generating' | 'error'
export type EngineKind = 'llm' | 'local' | null

interface LocalStateFull extends LocalState {
  lastChoice?: string
}

export function useStoryGame() {
  const [phase, setPhase] = useState<Phase>('welcome')
  const [scene, setScene] = useState<StoryScene | null>(null)
  const [log, setLog] = useState<LogEntry[]>([])
  const [engine, setEngine] = useState<EngineKind>(null)
  const [lastError, setLastError] = useState<string>('')

  const historyRef = useRef<HistoryEntry[]>([])
  const localStateRef = useRef<LocalStateFull | null>(null)
  const llmDownRef = useRef(false)
  const lastActionRef = useRef<(() => void) | null>(null)
  /** 本局穿越锁定的时代：由第一回生成结果确定，之后所有回合一律沿用，杜绝跨时代跳跃 */
  const pinnedEraRef = useRef<string | null>(null)

  const pushHistory = useCallback((s: StoryScene, choice: string) => {
    historyRef.current = [...historyRef.current, { scene: s.scene, summary: s.summary, choice }]
    setLog((prev) => [
      ...prev,
      { turn: s.turn, era: s.era, location: s.location, scene: s.scene, choice },
    ])
  }, [])

  const runLocal = useCallback(
    (choiceLabel: string | null): StoryScene => {
      if (choiceLabel === null || !localStateRef.current) {
        const prevEra = scene?.era
        const r = createOpening(prevEra)
        localStateRef.current = r.state as LocalStateFull
        return r.scene
      }
      const r = continueStory(localStateRef.current, choiceLabel)
      localStateRef.current = r.state as LocalStateFull
      return r.scene
    },
    [scene],
  )

  const generate = useCallback(
    async (choiceLabel: string | null) => {
      setPhase('generating')
      setLastError('')
      // 仅把每回的概要发给大模型做上下文，避免历史正文累积导致 token 超限；
      // era 锁定本局时代（第二回起提供），防止模型中途跳到别的时代。
      const request: StoryRequest = {
        era: pinnedEraRef.current ?? undefined,
        choice: choiceLabel ?? undefined,
        history: historyRef.current.map((h) => ({
          scene: h.summary ?? h.scene,
          choice: h.choice,
        })),
        turn: historyRef.current.length,
      }
      try {
        if (!llmDownRef.current) {
          const s = await generateWithLLM(request)
          setEngine('llm')
          if (choiceLabel !== null && scene) pushHistory(scene, choiceLabel)
          // 首回确定本局时代，之后不再更改
          pinnedEraRef.current ??= s.era ?? null
          setScene(s)
          setPhase('ready')
          return
        }
        throw new Error('llm_down')
      } catch (err) {
        // 中途（已有上一回正文）LLM 失败，但本地引擎没有可续写状态——
        // 说明本局此前都由 LLM 生成。此时绝不能用本地引擎另起炉灶，
        // 否则时代与故事会整体突变。改为报错、保留上一回，让用户重试同一回。
        if (choiceLabel !== null && scene && !localStateRef.current) {
          llmDownRef.current = false
          setLastError(err instanceof Error ? err.message : '未知错误')
          setPhase('error')
          return
        }
        llmDownRef.current = true
        setEngine('local')
        try {
          // 本地引擎即时生成，加一点延迟保留叙事节奏感
          await new Promise((r) => setTimeout(r, 600))
          const s = runLocal(choiceLabel)
          if (choiceLabel !== null && scene) pushHistory(scene, choiceLabel)
          pinnedEraRef.current ??= s.era ?? null
          setScene(s)
          setPhase('ready')
        } catch (e) {
          setLastError(e instanceof Error ? e.message : '未知错误')
          setPhase('error')
        }
      }
    },
    [scene, pushHistory, runLocal],
  )

  const start = useCallback(() => {
    historyRef.current = []
    localStateRef.current = null
    pinnedEraRef.current = null
    llmDownRef.current = false
    setLog([])
    setScene(null)
    const action = () => void generate(null)
    lastActionRef.current = action
    action()
  }, [generate])

  const choose = useCallback(
    (c: StoryChoice) => {
      if (phase === 'generating') return
      const action = () => void generate(c.label)
      lastActionRef.current = action
      action()
    },
    [generate, phase],
  )

  const retry = useCallback(() => {
    lastActionRef.current?.()
  }, [])

  const backToWelcome = useCallback(() => {
    setPhase('welcome')
    setScene(null)
    setLog([])
    historyRef.current = []
    localStateRef.current = null
    pinnedEraRef.current = null
    llmDownRef.current = false
  }, [])

  return { phase, scene, log, engine, lastError, start, choose, retry, backToWelcome }
}
