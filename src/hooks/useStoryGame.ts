import { useCallback, useRef, useState } from 'react'
import type { HistoryEntry, LogEntry, StoryChoice, StoryScene } from '../engine/types'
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

  const pushHistory = useCallback((s: StoryScene, choice: string) => {
    historyRef.current = [...historyRef.current, { scene: s.scene, choice }]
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
      const request = {
        choice: choiceLabel ?? undefined,
        history: historyRef.current,
        turn: historyRef.current.length,
      }
      try {
        if (!llmDownRef.current) {
          const s = await generateWithLLM(request)
          setEngine('llm')
          if (choiceLabel !== null && scene) pushHistory(scene, choiceLabel)
          setScene(s)
          setPhase('ready')
          return
        }
        throw new Error('llm_down')
      } catch {
        llmDownRef.current = true
        setEngine('local')
        try {
          // 本地引擎即时生成，加一点延迟保留叙事节奏感
          await new Promise((r) => setTimeout(r, 600))
          const s = runLocal(choiceLabel)
          if (choiceLabel !== null && scene) pushHistory(scene, choiceLabel)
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
  }, [])

  return { phase, scene, log, engine, lastError, start, choose, retry, backToWelcome }
}
