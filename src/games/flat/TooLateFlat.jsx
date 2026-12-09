import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'

/** Contrarreloj on phones: a ring timer over a grid of letter buttons. */
export default function TooLateFlat({ state, onPick, insets }) {
  const { letters, used, colors, canPick, turnId, turnSeconds, msLeft, playing, turnColor } = state
  const usedBy = new Map(used.map((u) => [u.letter, u.player]))
  const last = used.at(-1)?.letter
  const cols = letters.length > 20 ? 6 : 5
  const R = 26
  const C = 2 * Math.PI * R
  const start = turnSeconds ? Math.min(1, (msLeft ?? turnSeconds * 1000) / (turnSeconds * 1000)) : 0
  const secs = (msLeft ?? 0) / 1000

  return (
    <FlatStage insets={insets}>
      <div className="flex h-full w-full flex-col items-center justify-center gap-3">
        <svg viewBox="0 0 60 60" className="h-[min(18cqh,22cqw)] w-[min(18cqh,22cqw)] shrink-0" aria-hidden="true">
          <circle cx="30" cy="30" r={R} fill="#F7F1E3" stroke="rgba(34,37,46,.12)" strokeWidth="5" />
          {playing && turnSeconds && (
            <motion.circle
              key={turnId}
              cx="30"
              cy="30"
              r={R}
              fill="none"
              stroke={turnColor}
              strokeWidth="5"
              strokeLinecap="round"
              transform="rotate(-90 30 30)"
              strokeDasharray={C}
              initial={{ strokeDashoffset: C * (1 - start) }}
              animate={{ strokeDashoffset: C }}
              transition={{ duration: secs, ease: 'linear' }}
            />
          )}
        </svg>
        <div className="grid w-full gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, maxWidth: `calc(${cols} * min(16cqw, 9cqh))` }}>
          {letters.map((l) => {
            const by = usedBy.get(l)
            const free = !by && canPick
            return (
              <motion.button
                key={l}
                type="button"
                disabled={!free}
                onClick={() => free && onPick?.({ kind: 'letter', id: l })}
                whileTap={free ? { scale: 0.88 } : undefined}
                animate={{ y: by ? 2 : 0 }}
                className="flex aspect-square items-center justify-center rounded-2xl font-display text-[min(7cqw,4cqh)] font-extrabold"
                style={{
                  background: by ? colors[by] : '#F7F1E3',
                  color: by ? '#FFFFFF' : '#22252E',
                  opacity: by && l !== last ? 0.55 : 1,
                  boxShadow: by ? (l === last ? `0 0 14px ${colors[by]}` : 'none') : '0 4px 0 rgba(34,37,46,.18)',
                }}
              >
                {l}
              </motion.button>
            )
          })}
        </div>
      </div>
    </FlatStage>
  )
}
