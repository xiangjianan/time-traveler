import type { StoryRequest, StoryScene } from './types'
import { deriveSummary } from './gm'

/**
 * 大模型引擎：请求开发服务器上的 /api/story，
 * 由服务端调用 OpenAI 兼容接口（需配置 LLM_API_KEY 等环境变量）。
 * 未配置或失败时抛错，由调用方回退到本地引擎。
 */
export async function generateWithLLM(req: StoryRequest): Promise<StoryScene> {
  const res = await fetch('/api/story', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  })
  if (!res.ok) {
    throw new Error(`llm_unavailable:${res.status}`)
  }
  const data = (await res.json()) as StoryScene
  if (!data || typeof data.scene !== 'string' || !Array.isArray(data.choices)) {
    throw new Error('llm_bad_payload')
  }
  if (!data.summary || typeof data.summary !== 'string') {
    data.summary = deriveSummary(data.scene)
  }
  return data
}
