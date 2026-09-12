# 时空旅人 · 文字冒险

[English](README.md) | **简体中文**


一款由大模型驱动的历史穿越文字冒险网页游戏。每次开局随机坠入一段历史时空（盛唐长安、凯撒遇刺当日的罗马、大航海的帆船、1927 年的上海……），每一段剧情都由大模型即时编织，你的每个选择都会改变故事走向，并在第 6 回合后迎来属于你的结局。

## 玩法规则

- **开局**：随机时代 + 随机地点 + 随机突发事件，开局即卷入冲突。
- **回合**：每回合提供 3–4 个方向各异的选项（周旋 / 硬闯 / 暗查 / 交易……），剧情承接上一次选择的后果持续递进，每段 250–400 字，含感官细节与人物对话。
- **终章**：第 6 回合起剧情可能自然收束，第 9 回合强制结局，结局有多种走向（凯旋 / 遗憾 / 反讽 / 留下）。
- **日志**：页面底部可展开冒险日志，回顾每一回的剧情与你的选择。

## 本地部署

### 环境要求

- Node.js 20 及以上
- npm 10 及以上

### 安装与启动

```bash
# 1. 进入项目目录
cd time-traveler

# 2. 安装依赖（首次）
npm install

# 3. 配置大模型（见下节，可选但推荐）

# 4. 启动开发服务器
npm run dev
```

启动后访问终端输出的地址（默认 http://localhost:5173）。如需指定端口：

```bash
npm run dev -- --port 7300
```

### 其他命令

| 命令 | 作用 |
|---|---|
| `npm run dev` | 启动开发服务器（热更新，含大模型接口） |
| `npm run build` | 类型检查 + 生产构建，输出到 `dist/` |
| `npm run preview` | 本地预览生产构建（**注意：此模式没有大模型接口**，见下文「生产部署」） |

## 大模型配置

### 工作原理

游戏采用三层架构，API Key 只存在于服务端，不会进入浏览器：

```
浏览器 (React)  →  POST /api/story  →  Vite 中间件（持有 Key）  →  大模型 API
                  同源请求             vite.config.ts            OpenAI 兼容接口
```

- 前端 `src/engine/llm.ts` 只向同源 `/api/story` 发送 `{choice, history, turn}`。
- Vite 中间件（`vite.config.ts` 中的 `storyApi` 插件）拼接 GM 系统提示词，调用 OpenAI 兼容的 `chat/completions` 接口，提取 JSON 剧情返回。
- 任何一步失败，前端自动回退到**内置本地故事引擎**（12 个时代卡池 + 续写模板），游戏不会中断，页面右上角徽章会显示当前使用的引擎。

### 配置文件

在项目根目录创建 `.env`（可直接复制模板）：

```bash
cp .env.example .env
```

`.env` 支持三个变量：

| 变量 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `LLM_API_KEY` | 是 | 无 | 你的大模型 API Key |
| `LLM_BASE_URL` | 否 | `https://api.moonshot.cn/v1` | OpenAI 兼容接口地址 |
| `LLM_MODEL` | 否 | `kimi-k2-0905-preview` | 模型名称 |

常见服务商配置示例：

```bash
# 智谱 GLM（本项目实测推荐 glm-4-air，剧情质量明显优于免费的 glm-4-flash）
LLM_BASE_URL=https://open.bigmodel.cn/api/paas/v4
LLM_MODEL=glm-4-air

# Moonshot / Kimi
LLM_BASE_URL=https://api.moonshot.cn/v1
LLM_MODEL=kimi-k2-0905-preview

# DeepSeek
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_MODEL=deepseek-chat

# OpenAI
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
```

修改 `.env` 后**需要重启 `npm run dev`** 才能生效。

### 模型选择建议

叙事质量对模型能力比较敏感，实测结论：

- **推荐**：`glm-4-air`、`kimi-k2`、`deepseek-chat` 等主力模型——能遵守"剧情递进 + 250-400 字 + 对话与细节"的完整要求。
- **不推荐**：各家免费 mini/flash 级小模型——容易复述前文、忽略字数和递进要求，剧情原地踏步。

### 安全说明

- `.env` 已加入 `.gitignore`，不会被提交到版本库。
- API Key 仅在服务端使用，前端 bundle 中不包含任何凭据。
- 不要在公开渠道（聊天、截图、issue）中泄露 Key；如已泄露请立即到服务商控制台轮换。

## 接口契约

`POST /api/story`

请求体：

```json
{
  "choice": "玩家上一轮选择的行动文本（开局时省略）",
  "history": [{ "scene": "上一段剧情", "choice": "当时的选择" }],
  "turn": 1
}
```

响应体（同时也是前端渲染与 Widget 版本共用的剧情 schema）：

```json
{
  "era": "唐 · 天宝年间",
  "location": "长安城西市",
  "scene": "剧情正文 250-400 字……",
  "choices": [
    { "id": "A", "label": "具体行动", "hint": "风险与收益提示" }
  ],
  "turn": 2,
  "ending": false
}
```

错误码：`405` 方法不允许；`501` 未配置 Key（前端回退本地引擎）；`502` 上游大模型调用失败（前端回退本地引擎）。

## 生产部署

`npm run build` 输出的 `dist/` 是纯静态站点，可部署到任意静态托管（Vercel / Netlify / GitHub Pages）。**但请注意**：`/api/story` 是 Vite 开发服务器中间件，只存在于 `npm run dev` 中。静态部署后大模型接口不可用，游戏会自动以本地故事引擎运行。若要在生产环境使用大模型，需要将 `vite.config.ts` 中 `storyApi` 的逻辑迁移为一个独立的后端服务（Node/Express、Serverless Function 均可，约 80 行代码），并让前端请求指向该服务地址。

## 项目结构

```
time-traveler/
├── index.html                  # 入口页面
├── vite.config.ts              # Vite 配置 + /api/story 大模型中间件 + GM 提示词
├── .env.example                # 配置模板（复制为 .env 后填写）
├── src/
│   ├── pages/Home.tsx          # 游戏主界面
│   ├── hooks/useStoryGame.ts   # 游戏状态机（回合/历史/引擎切换/重试）
│   ├── engine/
│   │   ├── types.ts            # 剧情数据结构定义
│   │   ├── llm.ts              # 大模型引擎（调用 /api/story）
│   │   └── localEngine.ts      # 本地后备引擎（时代卡池 + 续写模板）
│   └── components/
│       ├── Starfield.tsx       # 时光尘埃粒子背景
│       └── Typewriter.tsx      # 打字机叙事组件
└── dist/                       # 生产构建输出（npm run build 生成）
```

## 技术栈

React 19 + TypeScript + Vite 7 + Tailwind CSS 3（shadcn/ui 主题）+ 任意 OpenAI 兼容大模型。
