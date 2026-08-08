import { useState } from 'react'
import Starfield from '../components/Starfield'
import Typewriter from '../components/Typewriter'
import Generating from '../components/Generating'
import { useStoryGame } from '../hooks/useStoryGame'
import type { StoryChoice } from '../engine/types'

function ChoiceButton({
  choice,
  disabled,
  onPick,
}: {
  choice: StoryChoice
  disabled: boolean
  onPick: (c: StoryChoice) => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPick(choice)}
      className="group flex w-full items-baseline gap-3 rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-3 text-left backdrop-blur transition hover:border-amber-400/70 hover:bg-slate-800/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="shrink-0 font-mono text-xs font-bold text-amber-400">{choice.id}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-semibold text-slate-100 group-hover:text-amber-100">
          {choice.label}
        </span>
        {choice.hint && <span className="text-xs text-slate-400">{choice.hint}</span>}
      </span>
    </button>
  )
}

export default function Home() {
  const { phase, scene, log, engine, lastError, start, choose, retry, backToWelcome } =
    useStoryGame()
  const [showLog, setShowLog] = useState(false)

  const generating = phase === 'generating'
  const started = phase !== 'welcome'

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-slate-950 via-[#0d1024] to-slate-950 text-slate-100">
      <Starfield />

      <div className="relative mx-auto flex min-h-screen w-full max-w-2xl flex-col px-5 pb-8 pt-[calc(2.5rem+env(safe-area-inset-top))] sm:px-8">
        {/* 顶栏 */}
        <header className="mb-8 flex items-center justify-between">
          <button
            type="button"
            onClick={backToWelcome}
            className="font-song text-xl font-bold tracking-wide text-amber-200/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            时空旅人
          </button>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            {engine && (
              <span className="rounded-full border border-slate-700 px-2.5 py-1">
                {engine === 'llm' ? '大模型引擎' : '本地故事引擎'}
              </span>
            )}
            {scene && (
              <button
                type="button"
                onClick={start}
                disabled={generating}
                className="rounded-full border border-slate-700 px-2.5 py-1 text-slate-300 transition hover:border-amber-400/70 hover:text-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 disabled:opacity-50"
              >
                重新穿越
              </button>
            )}
          </div>
        </header>

        {/* 欢迎页 */}
        {phase === 'welcome' && (
          <main className="flex flex-1 flex-col items-start justify-center pb-24">
            <p className="mb-3 text-xs tracking-[0.3em] text-amber-400/80">TEXT ADVENTURE</p>
            <h1 className="font-song mb-5 text-4xl font-bold leading-tight text-slate-50 sm:text-5xl">
              坠入任意一段
              <span className="text-glow text-amber-300">历史</span>
            </h1>
            <p className="font-song mb-8 max-w-lg text-base leading-8 text-slate-300">
              你将穿越到一个随机的时代与地点——长安的夜市、罗马的元老院、大航海的帆船……每一段剧情都由故事引擎即时编织，你的每个选择都会改变走向，并在第六回合后迎来属于你的结局。
            </p>
            <button
              type="button"
              onClick={start}
              className="rounded-xl bg-amber-400 px-8 py-3.5 text-sm font-bold text-slate-950 shadow-[0_0_30px_rgba(251,191,36,0.35)] transition hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200"
            >
              开始新的穿越
            </button>
          </main>
        )}

        {/* 游戏区：已开始后，生成中 / 就绪 / 出错 三种状态都不会白屏 */}
        {started && (
          <main className="flex-1 pb-16">
            {/* 时代与地点：有场景时稳定显示（生成下一回时也保留，避免视觉跳动） */}
            {scene && (
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-amber-400/60 px-3 py-1 text-xs font-semibold text-amber-300">
                  {scene.era}
                </span>
                <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
                  {scene.location}
                </span>
                <span className="ml-auto text-xs text-slate-500">第 {scene.turn} 回</span>
              </div>
            )}

            {scene?.ending && !generating && (
              <p className="mb-3 text-center text-xs font-bold tracking-[0.5em] text-amber-400">
                — 终 章 —
              </p>
            )}

            {/* 正文区：生成中显示旋转加载占位，杜绝白屏 */}
            {generating ? (
              <Generating />
            ) : scene ? (
              <>
                {/* 剧情正文 */}
                <div className="mb-6 rounded-2xl border border-slate-800 bg-slate-900/50 p-5 backdrop-blur sm:p-6">
                  <Typewriter
                    key={scene.turn + scene.scene.length}
                    text={scene.scene}
                    className="font-song text-[15px] leading-9 text-slate-100"
                  />
                </div>

                {/* 选项 */}
                {!scene.ending && scene.choices.length > 0 && (
                  <div className="flex flex-col gap-2.5" role="group" aria-label="选择你的下一步行动">
                    {scene.choices.map((c) => (
                      <ChoiceButton key={c.id} choice={c} disabled={generating} onPick={choose} />
                    ))}
                  </div>
                )}

                {/* 终章操作 */}
                {scene.ending && (
                  <button
                    type="button"
                    onClick={start}
                    disabled={generating}
                    className="mt-2 w-full rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200 disabled:opacity-60"
                  >
                    再次穿越，开启新的命运
                  </button>
                )}

                {/* 状态行 */}
                <div className="mt-4 flex min-h-5 items-center gap-3">
                  {phase === 'error' && (
                    <span className="text-xs text-rose-400">
                      时空信号中断（{lastError}）
                      <button type="button" onClick={retry} className="ml-2 underline">重试</button>
                    </span>
                  )}
                  {phase !== 'error' && !scene.ending && (
                    <span className="text-xs text-slate-500">你的选择将决定故事走向</span>
                  )}
                </div>
              </>
            ) : phase === 'error' ? (
              /* 首回合生成失败（尚无场景）：给出重试入口，避免白屏 */
              <div className="flex min-h-[42vh] flex-col items-center justify-center gap-4 py-10 text-center">
                <p className="text-sm text-rose-400">时空信号中断（{lastError}）</p>
                <button
                  type="button"
                  onClick={retry}
                  className="rounded-xl border border-amber-400/70 px-6 py-2.5 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  重试
                </button>
              </div>
            ) : null}

            {/* 冒险日志：仅就绪时显示，避免生成中分散注意力 */}
            {!generating && scene && log.length > 0 && (
              <div className="mt-8 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => setShowLog((v) => !v)}
                  className="text-xs text-slate-400 transition hover:text-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  {showLog ? '▾ 收起冒险日志' : `▸ 冒险日志（${log.length} 回）`}
                </button>
                {showLog && (
                  <ol className="mt-3 flex flex-col gap-4">
                    {log.map((entry) => (
                      <li key={entry.turn} className="rounded-xl border border-slate-800/80 bg-slate-900/30 p-4">
                        <p className="mb-1 text-[11px] text-slate-500">
                          第 {entry.turn} 回 · {entry.era} · {entry.location}
                        </p>
                        <div className="mb-2 flex flex-col gap-1.5">
                          {entry.scene
                            .split(/\n{2,}/)
                            .map((p) => p.trim())
                            .filter(Boolean)
                            .map((p, i) => (
                              <p
                                key={i}
                                className="font-song indent-[1.5em] text-[13px] leading-7 text-slate-300"
                              >
                                {p}
                              </p>
                            ))}
                        </div>
                        <p className="text-xs text-amber-300/90">➤ 你的选择：{entry.choice}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </main>
        )}

        <footer className="mt-auto pt-6 text-center text-[11px] text-slate-600">
          时空旅人 · 每一次点击，都是一条新的时间线
        </footer>
      </div>
    </div>
  )
}
