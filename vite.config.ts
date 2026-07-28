import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'
import {
  DEFAULT_BASE_URL,
  DEFAULT_MODEL,
  buildChatRequestBody,
  extractFirstJsonObject,
} from './src/engine/gm'

/** /api/story：把剧情请求转发给 OpenAI 兼容的大模型接口 */
function storyApi(): Plugin {
  return {
    name: 'story-api',
    configureServer(server) {
      server.middlewares.use('/api/story', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'method_not_allowed' }))
          return
        }
        const baseUrl = process.env.LLM_BASE_URL || DEFAULT_BASE_URL
        const apiKey = process.env.LLM_API_KEY
        const model = process.env.LLM_MODEL || DEFAULT_MODEL
        if (!apiKey) {
          res.statusCode = 501
          res.end(JSON.stringify({ error: 'llm_not_configured' }))
          return
        }
        try {
          let body = ''
          for await (const chunk of req) body += chunk
          const storyReq = JSON.parse(body || '{}')

          const upstream = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify(buildChatRequestBody(storyReq, model)),
          })
          if (!upstream.ok) {
            res.statusCode = 502
            res.end(JSON.stringify({ error: 'llm_upstream_error', status: upstream.status }))
            return
          }
          const data = (await upstream.json()) as {
            choices?: { message?: { content?: string } }[]
          }
          const text: string = data?.choices?.[0]?.message?.content ?? ''
          const scene = extractFirstJsonObject(text)
          res.statusCode = 200
          res.end(JSON.stringify(scene))
        } catch (e) {
          res.statusCode = 502
          res.end(JSON.stringify({ error: 'llm_proxy_error', message: String(e) }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // 加载项目根目录 .env（LLM_API_KEY / LLM_BASE_URL / LLM_MODEL）到 process.env
  Object.assign(process.env, loadEnv(mode, __dirname, ''))
  return {
    base: './',
    plugins: [inspectAttr(), react(), storyApi()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  }
});
