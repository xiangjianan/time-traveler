export interface StoryChoice {
  id: string
  label: string
  hint?: string
}

export interface StoryScene {
  era: string
  location: string
  scene: string
  choices: StoryChoice[]
  turn: number
  ending: boolean
}

export interface HistoryEntry {
  scene: string
  choice: string
}

export interface StoryRequest {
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
