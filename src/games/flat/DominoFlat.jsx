import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'

const sameTile = (a, b) => !!a && !!b && ((a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]))

// pip positions on a 0..10 half
const PIPS = {
  0: [],
  1: [[5, 5]],
  2: [[2.5, 2.5], [7.5, 7.5]],
  3: [[2.5, 2.5], [5, 5], [7.5, 7.5]],
  4: [[2.5, 2.5], [7.5, 2.5], [2.5, 7.5], [7.5, 7.5]],
  5: [[2.5, 2.5], [7.5, 2.5], [5, 5], [2.5, 7.5], [7.5, 7.5]],
  6: [[2.5, 2.2], [7.5, 2.2], [2.5, 5], [7.5, 5], [2.5, 7.8], [7.5, 7.8]],
}

/** One domino, `horizontal` for the line on the table. */
function Tile({ a, b, horizontal = false, back = false, className = '', style }) {
  const half = (n, ox, oy) => PIPS[n].map(([x, y], i) => <circle key={`${ox}-${oy}-${i}`} cx={ox + (horizontal ? x : x)} cy={oy + y} r="1.15" fill="#22252E" />)
  return (
    <svg viewBox={horizontal ? '0 0 20 10' : '0 0 10 20'} className={className} style={style} aria-label={back ? 'Ficha boca abajo' : `${a}|${b}`}>
      <rect x="0.3" y="0.3" width={horizontal ? 19.4 : 9.4} height={horizontal ? 9.4 : 19.4} rx="1.6" fill={back ? '#2F4858' : '#F7F2E6'} stroke="rgba(34,37,46,.35)" strokeWidth="0.4" />
      {!back && (
        <>
          {horizontal ? <line x1="10" y1="1.5" x2="10" y2="8.5" stroke="rgba(34,37,46,.4)" strokeWidth="0.4" /> : <line x1="1.5" y1="10" x2="8.5" y2="10" stroke="rgba(34,37,46,.4)" strokeWidth="0.4" />}
          {half(a, 0, 0)}
          {horizontal ? half(b, 10, 0) : half(b, 0, 10)}
        </>
      )}
    </svg>
  )
}

/**
 * Dominó on phones: the line wraps across the felt, your hand at the bottom
 * (playable tiles rise), your partner's tiles face down at the top and the
 * boneyard as a button when you must draw. Same picks as the 3D table.
 */
export default function DominoFlat({ state, onPick, insets }) {
  const { game, me, selected } = state
  const other = game.players.find((p) => p !== me)
  const myTurn = game.phase === 'playing' && game.turn === me
  const hand = game.hands[me] ?? []
  const playable = (t) => myTurn && game.moves.some((m) => sameTile(m.tile, t))
  const theirs = game.phase === 'playing' ? game.counts[other] ?? 0 : 0
  const canDraw = myTurn && game.mustDraw && game.options?.boneyard && game.pool > 0
  const ends = selected && game.line.length ? { left: 0, right: game.line.length - 1 } : null

  return (
    <FlatStage insets={insets} className="!px-0">
      <div className="absolute inset-1 rounded-[1.6rem] bg-[#2E6B4F] shadow-[inset_0_0_0_6px_#6B4A33]" />
      <div className="relative flex h-full w-full flex-col items-center justify-between px-3 py-3">
        <div className="flex h-7 items-center gap-0.5">
          {Array.from({ length: theirs }, (_, i) => <Tile key={i} back className="h-7 w-3.5" />)}
        </div>

        <div className="flex min-h-0 w-full flex-1 flex-wrap content-center items-center justify-center gap-[3px] overflow-y-auto py-2">
          {game.line.map((t, i) => {
            const double = t[0] === t[1]
            const side = ends && (i === ends.left ? 'left' : i === ends.right ? 'right' : null)
            return (
              <motion.button
                key={`${t[0]}-${t[1]}-${i}`}
                type="button"
                disabled={!side}
                onClick={() => side && onPick?.({ kind: 'end', id: side })}
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                className="rounded-[3px]"
                style={side ? { boxShadow: '0 0 0 3px #F7C948, 0 0 12px #F7C948' } : undefined}
                aria-label={side ? `Jugar en la punta ${side === 'left' ? 'izquierda' : 'derecha'}` : undefined}
              >
                <Tile a={t[0]} b={t[1]} horizontal={!double} className={double ? 'h-10 w-5' : 'h-5 w-10'} />
              </motion.button>
            )
          })}
          {!game.line.length && <p className="text-sm font-semibold text-white/70">La mesa está vacía</p>}
        </div>

        {canDraw && (
          <motion.button
            type="button"
            onClick={() => onPick?.({ kind: 'pile', id: 'draw' })}
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 1.2 }}
            className="mb-2 flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-ink shadow"
          >
            <Tile back className="h-6 w-3" /> Robar del pozo ({game.pool})
          </motion.button>
        )}

        <div className="flex flex-wrap items-end justify-center gap-1">
          {hand.map((t, i) => {
            const can = playable(t)
            const sel = sameTile(selected, t)
            return (
              <motion.button
                key={`${t[0]}-${t[1]}`}
                type="button"
                disabled={!can}
                onClick={() => can && onPick?.({ kind: 'tile', id: `${t[0]}-${t[1]}` })}
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: sel ? -14 : can ? -6 : 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22, delay: i * 0.03 }}
                className="rounded-md"
                style={{ boxShadow: can ? `0 0 0 2px #F7C948${sel ? ', 0 0 14px #F7C948' : ''}` : undefined, filter: myTurn && !can ? 'brightness(.85)' : undefined }}
              >
                <Tile a={t[0]} b={t[1]} className="h-14 w-7" />
              </motion.button>
            )
          })}
        </div>
      </div>
    </FlatStage>
  )
}
