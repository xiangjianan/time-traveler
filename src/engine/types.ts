export interface StoryChoice {
  id: string
  label: string
  hint?: string
}

export interface StoryScene {
  era: string
  location: string
  scene: string
  /** 本章概要：供下一回作为上下文使用，避免把完整正文重复塞入大模型 */
  summary?: string
  choices: StoryChoice[]
  turn: number
  ending: boolean
}

export interface HistoryEntry {
  /** 完整正文：仅用于冒险日志展示 */
  scene: string
  /** 本章概要：发送给大模型的历史上下文使用（缺失时回退到正文） */
  summary?: string
  choice: string
}

export interface StoryRequest {
  /** 本局穿越锁定的时代（第二回起传入），杜绝同一局内跨时代跳跃 */
  era?: string
  choice?: string
  history: HistoryEntry[]
  turn: number
}

export interface LogEntry {
  turn: number
  era: string
  location: string
  scene: string
  choice: string
}
