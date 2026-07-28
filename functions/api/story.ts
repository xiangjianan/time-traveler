/**
 * /api/story —— Cloudflare Pages Function。
 *
 * 与本地 Vite 开发服务器中间件（vite.config.ts 中的 storyApi）行为完全一致：
 * 接收前端剧情请求，注入服务端 LLM_API_KEY，转发到 OpenAI 兼容接口，
 * 解析出第一个 JSON 对象后返回。API Key 仅存在于服务端，不会下发到前端。
 */
import {
  DEFAULT_BASE_URL,
  DEFAULT_MODEL,
  buildChatRequestBody,
  extractFirstJsonObject,
} from '../../src/engine/gm'

interface Env {
  LLM_API_KEY?: string
  LLM_BASE_URL?: string
  LLM_MODEL?: string
}

interface UpstreamChatResponse {
  choices?: { message?: { content?: string } }[]
}

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' }

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS })
}

export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  const apiKey = ctx.env.LLM_API_KEY
  const baseUrl = ctx.env.LLM_BASE_URL || DEFAULT_BASE_URL
  const model = ctx.env.LLM_MODEL || DEFAULT_MODEL

  if (!apiKey) {
    return json({ error: 'llm_not_configured' }, 501)
  }

  let storyReq: unknown
  try {
    storyReq = await ctx.request.json()
  } catch {
    return json({ error: 'bad_request' }, 400)
  }

  try {
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(buildChatRequestBody(storyReq, model)),
    })

    if (!upstream.ok) {
      return json({ error: 'llm_upstream_error', status: upstream.status }, 502)
    }

    const data = (await upstream.json()) as UpstreamChatResponse
    const text: string = data?.choices?.[0]?.message?.content ?? ''
    const scene = extractFirstJsonObject(text)
    return json(scene, 200)
  } catch (e) {
    return json({ error: 'llm_proxy_error', message: String(e) }, 502)
  }
}

/** 非 POST 请求统一拒绝 */
export const onRequest: PagesFunction<Env> = () =>
  json({ error: 'method_not_allowed' }, 405)
