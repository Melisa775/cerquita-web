import { motion } from 'motion/react'
import PlayingCard, { CARD_COLORS } from '../../components/PlayingCard'
import { FlatStage } from '../../components/stage/flat'

/**
 * Una on phones: the other players' hands face down at the top, the draw
 * pile and the discard pile in the middle (a ring shows the color in play)
 * and your hand fanned at the bottom, playable cards raised. Same picks as
 * the 3D table.
 */
export default function UnaFlat({ state, onPick, insets }) {
  const { game, me, colors } = state
  const playing = game.phase === 'playing'
  const myTurn = playing && game.turn === me
  const hand = playing ? game.hand : []
  const playable = new Set(myTurn ? game.playable : [])
  const canDraw = myTurn && game.drawn == null
  const others = game.players.filter((p) => p !== me)
  const ring = game.color ? CARD_COLORS[game.color]?.fill : '#FFFFFF'
  const n = hand.length
  // overlap more as the hand grows so it always fits the width
  const cardW = 58
  const step = `min(${cardW * 0.8}px, calc((100cqw - ${cardW}px - 1rem) / ${Math.max(1, n - 1)}))`

  return (
    <FlatStage insets={insets} className="!px-0">
      <div className="absolute inset-1 rounded-[1.6rem] bg-[#3A4A6B] shadow-[inset_0_0_0_6px_#5B4636]" />
      <div className="relative flex h-full w-full flex-col items-center justify-between px-2 py-3">
        <div className="flex flex-wrap justify-center gap-3">
          {others.map((p) => {
            const count = playing ? Math.min(game.counts[p] ?? 0, 12) : 0
            return (
              <div key={p} className="flex flex-col items-center gap-0.5">
                <div className="flex">
                  {Array.from({ length: count }, (_, i) => (
                    <PlayingCard key={i} faceDown width={22} style={{ marginLeft: i ? -15 : 0 }} />
                  ))}
                </div>
                <span className="rounded-full bg-white/90 px-2 text-[10px] font-bold" style={{ color: colors[p], boxShadow: game.turn === p && playing ? `0 0 0 2px ${colors[p]}` : undefined }}>
                  {p} · {game.counts[p] ?? 0}
                </span>
              </div>
            )
          })}
        </div>

        <div className="flex items-center gap-5">
          <motion.button
            type="button"
            disabled={!canDraw}
            onClick={() => canDraw && onPick?.({ kind: 'pile', id: 'draw' })}
            animate={canDraw ? { scale: [1, 1.05, 1] } : { scale: 1 }}
            transition={canDraw ? { repeat: Infinity, duration: 1.3 } : undefined}
            className="rounded-xl"
            style={{ boxShadow: canDraw ? '0 0 0 3px #F7C948, 0 0 16px #F7C948' : undefined }}
            aria-label="Robar del mazo"
          >
            <PlayingCard faceDown width={70} />
          </motion.button>
          <div className="relative rounded-2xl p-1.5" style={{ boxShadow: `0 0 0 4px ${ring}` }}>
            {game.top && (
              <motion.div key={game.top.id} initial={{ y: 60, rotate: -20, opacity: 0 }} animate={{ y: 0, rotate: ((game.top.id * 37) % 21) - 10, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }}>
                <PlayingCard card={game.top} width={70} />
              </motion.div>
            )}
            {game.pending > 0 && <span className="absolute -right-3 -top-3 rounded-full bg-danger px-2 py-0.5 text-sm font-extrabold text-white">+{game.pending}</span>}
          </div>
        </div>

        <div className="flex w-full justify-center" style={{ paddingTop: 16 }}>
          {hand.map((c, i) => {
            const ok = playable.has(c.id)
            return (
              <motion.button
                key={c.id}
                type="button"
                disabled={!ok}
                onClick={() => ok && onPick?.({ kind: 'card', id: c.id })}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: ok ? -14 : 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                className="shrink-0 rounded-xl"
                style={{ marginLeft: i ? `calc(${step} - ${cardW}px)` : 0, zIndex: i, filter: myTurn && !ok ? 'brightness(.75)' : undefined }}
              >
                <PlayingCard card={c} width={cardW} />
              </motion.button>
            )
          })}
        </div>
      </div>
    </FlatStage>
  )
}
