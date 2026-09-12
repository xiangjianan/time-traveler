# Time Traveler · A Text Adventure

**English** | [简体中文](README.zh-CN.md)

A browser-based historical time-travel text adventure powered by large language models. Each run randomly drops you into a historical era (Chang'an at the height of the Tang, Rome on the day of Caesar's assassination, a sailing ship in the Age of Exploration, Shanghai in 1927 …). Every scene is woven on the fly by the LLM, every choice you make changes where the story goes, and after turn 6 an ending of your own awaits.

## How to Play

- **Opening**: random era + random location + random incident — you're thrown into conflict from the start.
- **Turns**: each turn offers 3–4 options pointing in different directions (negotiate / force your way in / investigate quietly / make a deal …). The story keeps building on the consequences of your last choice; each segment runs 250–400 characters and includes sensory detail and dialogue.
- **Finale**: from turn 6 the story may naturally converge; turn 9 forces an ending. Endings come in several flavors (triumph / regret / irony / staying).
- **Log**: an adventure log at the bottom of the page can be expanded to review each turn's story and your choices.

## Local Setup

### Requirements

- Node.js 20 or later
- npm 10 or later

### Install & Run

```bash
# 1. Enter the project directory
cd time-traveler

# 2. Install dependencies (first time)
npm install

# 3. Configure the LLM (see the next section; optional but recommended)

# 4. Start the dev server
npm run dev
```

Once started, visit the address printed in the terminal (default http://localhost:5173). To use a specific port:

```bash
npm run dev -- --port 7300
```

### Other Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Starts the dev server (hot reload, includes the LLM API) |
| `npm run build` | Type check + production build, output to `dist/` |
| `npm run preview` | Preview the production build locally (**note: this mode has no LLM API**, see "Production Deployment" below) |

## LLM Configuration

### How It Works

The game uses a three-layer architecture; the API key exists only on the server side and never reaches the browser:

```
Browser (React)  →  POST /api/story  →  Vite middleware (holds the Key)  →  LLM API
                  same-origin request     vite.config.ts                     OpenAI-compatible API
```

- The frontend `src/engine/llm.ts` only sends `{choice, history, turn}` to the same-origin `/api/story`.
- The Vite middleware (the `storyApi` plugin in `vite.config.ts`) assembles the GM system prompt, calls an OpenAI-compatible `chat/completions` endpoint, and returns the extracted JSON story.
- If any step fails, the frontend automatically falls back to the **built-in local story engine** (a card pool of 12 eras + continuation templates), so the game never interrupts; a badge in the top-right corner shows which engine is currently in use.

### Configuration File

Create `.env` in the project root (you can copy the template directly):

```bash
cp .env.example .env
```

`.env` supports three variables:

| Variable | Required | Default | Description |
|---|---|---|---|
| `LLM_API_KEY` | Yes | none | Your LLM API key |
| `LLM_BASE_URL` | No | `https://api.moonshot.cn/v1` | OpenAI-compatible API base URL |
| `LLM_MODEL` | No | `kimi-k2-0905-preview` | Model name |

Configuration examples for common providers:

```bash
# Zhipu GLM (in this project's testing, glm-4-air is recommended — story quality is clearly better than the free glm-4-flash)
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

After changing `.env`, **you must restart `npm run dev`** for the change to take effect.

### Model Selection Tips

Narrative quality is fairly sensitive to model capability. Findings from real testing:

- **Recommended**: `glm-4-air`, `kimi-k2`, `deepseek-chat` and other flagship models — they can follow the complete requirements of "progressive story + 250–400 characters + dialogue and detail".
- **Not recommended**: the free mini/flash-tier models from various providers — they tend to repeat earlier text, ignore the length and progression requirements, and the story stalls in place.

### Security Notes

- `.env` is listed in `.gitignore` and will not be committed to the repository.
- The API key is used only on the server side; the frontend bundle contains no credentials.
- Never leak the key in public channels (chats, screenshots, issues); if it has leaked, rotate it immediately in your provider's console.

## API Contract

`POST /api/story`

Request body:

```json
{
  "choice": "the player's chosen action from the previous turn (omitted at game start)",
  "history": [{ "scene": "previous scene", "choice": "the choice made" }],
  "turn": 1
}
```

Response body (also the story schema shared by the frontend rendering and the Widget version):

```json
{
  "era": "Tang Dynasty · Tianbao era",
  "location": "West Market of Chang'an",
  "scene": "main story text, 250-400 characters ...",
  "choices": [
    { "id": "A", "label": "a concrete action", "hint": "risk and reward hint" }
  ],
  "turn": 2,
  "ending": false
}
```

Error codes: `405` method not allowed; `501` key not configured (the frontend falls back to the local engine); `502` upstream LLM call failed (the frontend falls back to the local engine).

## Production Deployment

The `dist/` produced by `npm run build` is a purely static site that can be deployed to any static host (Vercel / Netlify / GitHub Pages). **But note**: `/api/story` is a Vite dev-server middleware that only exists under `npm run dev`. On a static deployment the LLM API is unavailable and the game automatically runs on the local story engine. To use an LLM in production, port the `storyApi` logic from `vite.config.ts` into a standalone backend service (Node/Express or a Serverless Function both work, roughly 80 lines of code), and point the frontend requests at that service's address.

## Project Structure

```
time-traveler/
├── index.html                  # Entry page
├── vite.config.ts              # Vite config + /api/story LLM middleware + GM prompt
├── .env.example                # Config template (copy to .env and fill in)
├── src/
│   ├── pages/Home.tsx          # Main game UI
│   ├── hooks/useStoryGame.ts   # Game state machine (turns/history/engine switching/retry)
│   ├── engine/
│   │   ├── types.ts            # Story data structure definitions
│   │   ├── llm.ts              # LLM engine (calls /api/story)
│   │   └── localEngine.ts      # Local fallback engine (era card pool + continuation templates)
│   └── components/
│       ├── Starfield.tsx       # Time-dust particle background
│       └── Typewriter.tsx      # Typewriter narrative component
└── dist/                       # Production build output (generated by npm run build)
```

## Tech Stack

React 19 + TypeScript + Vite 7 + Tailwind CSS 3 (shadcn/ui theme) + any OpenAI-compatible LLM.
