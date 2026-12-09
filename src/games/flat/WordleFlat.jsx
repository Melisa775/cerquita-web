import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'

/** Wordle on phones: the classic flat grid. */
export default function WordleFlat({ state, insets }) {
  const { length, maxTries, rows, draft, typerColor, shakeKey, colors } = state
  const cols = `repeat(${length}, minmax(0, 1fr))`
  return (
    <FlatStage insets={insets}>
      <div className="grid gap-1.5" style={{ width: `min(100cqw, calc(100cqh * ${length} / ${maxTries}))`, gridTemplateRows: `repeat(${maxTries}, minmax(0, 1fr))` }}>
        {Array.from({ length: maxTries }, (_, r) => {
          const row = rows[r]
          const isDraft = !row && r === rows.length && draft != null
          const won = row?.marks.every((m) => m === 'correct')
          return (
            <motion.div
              key={isDraft ? `draft-${shakeKey}` : r}
              className="grid gap-1.5"
              style={{ gridTemplateColumns: cols }}
              animate={isDraft && shakeKey ? { x: [0, -8, 8, -6, 6, 0] } : undefined}
              transition={{ duration: 0.35 }}
            >
              {Array.from({ length }, (_, c) => {
                const ch = row ? row.word[c] : isDraft ? draft[c] : ''
                const mark = row?.marks[c]
                return (
                  <motion.span
                    key={row ? `done-${c}` : `${c}-${ch ?? ''}`}
                    initial={row ? { rotateX: -90 } : ch ? { scale: 0.8 } : false}
                    animate={row ? { rotateX: 0, y: won ? [0, -10, 0] : 0 } : { scale: 1 }}
                    transition={{ delay: row ? c * 0.12 + (won ? 0 : 0) : 0, duration: 0.3 }}
                    className="flex aspect-square items-center justify-center rounded-lg font-display text-[min(7cqw,3.2cqh)] font-extrabold uppercase shadow-sm"
                    style={{
                      background: mark ? colors[mark] : ch ? '#F7F1E3' : 'rgba(255,255,255,.45)',
                      color: mark ? '#FFFFFF' : '#22252E',
                      boxShadow: !mark && ch && isDraft ? `inset 0 0 0 2px ${typerColor}` : undefined,
                    }}
                  >
                    {ch ?? ''}
                  </motion.span>
                )
              })}
            </motion.div>
          )
        })}
      </div>
    </FlatStage>
  )
}
