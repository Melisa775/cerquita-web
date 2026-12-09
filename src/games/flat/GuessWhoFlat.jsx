import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'

const src = (svg) => (svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : undefined)

/**
 * Adivina quién on phones: a flat grid of cards. Tap a card to flip it down
 * (or back up); while guessing, tapping picks a character.
 */
export default function GuessWhoFlat({ state, onPick, insets }) {
  const { characters, portraits, flipped, picked, guessing, interactive, color } = state // the secret one is in the HUD
  const n = characters.length
  const cols = n > 20 ? 6 : n > 12 ? 5 : 4
  const rows = Math.ceil(n / cols)
  return (
    <FlatStage insets={insets}>
      <div className="flex h-full w-full flex-col items-center justify-center gap-2">
        <div className="grid min-h-0 gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, width: `min(100cqw, calc(100cqh * ${cols} / (${rows} * 1.25)))` }}>
          {characters.map((c, i) => {
            const down = flipped.has(c.id)
            const isPicked = picked === c.id
            const can = interactive && (!guessing || !down)
            return (
              <motion.button
                key={c.id}
                type="button"
                disabled={!can}
                onClick={() => can && onPick?.({ kind: 'char', id: c.id })}
                initial={{ y: -24, opacity: 0 }}
                animate={{ y: 0, opacity: 1, rotateX: down ? 70 : 0, scale: isPicked ? 1.08 : 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 20, delay: i * 0.015 }}
                style={{ transformOrigin: 'bottom', boxShadow: isPicked ? `0 0 0 3px ${color}, 0 0 14px ${color}` : '0 2px 0 rgba(34,37,46,.2)' }}
                className="flex flex-col overflow-hidden rounded-lg bg-[#FBF8F1]"
                aria-pressed={down}
                aria-label={c.name}
              >
                {down ? (
                  <span className="aspect-square w-full" style={{ background: color }} />
                ) : (
                  <img src={src(portraits[c.id])} alt="" className="aspect-square w-full" draggable="false" />
                )}
                <span className="truncate px-0.5 text-center text-[9px] font-bold leading-4">{c.name}</span>
              </motion.button>
            )
          })}
        </div>
      </div>
    </FlatStage>
  )
}
