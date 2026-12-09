import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'
import { softSpring } from '../../lib/motion'

/** Stop on phones: the round's letter, a row of lights per player and the buzzer. */
export default function StopFlat({ state, insets }) {
  // the ¡Stop! button lives in the answers form, right under this
  const { letter, round, filled, total, colors } = state
  const box = 'min(92cqh, 34cqw)'
  return (
    <FlatStage insets={insets}>
      <div className="flex h-full w-full items-center justify-center gap-4">
        <motion.div
          key={`${round}-${letter}`}
          initial={{ rotateX: 360 * 3, opacity: 0 }}
          animate={{ rotateX: 0, opacity: 1 }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
          className="flex shrink-0 items-center justify-center rounded-2xl bg-ink font-display font-extrabold text-white shadow-lg"
          style={{ width: box, height: box, fontSize: `calc(${box} * 0.65)` }}
        >
          {letter ?? '?'}
        </motion.div>
        <div className="flex flex-col gap-1.5">
          {Object.keys(filled).map((p) => (
            <div key={p} className="flex items-center gap-1" aria-label={`${p}: ${filled[p]} de ${total}`}>
              {Array.from({ length: total }, (_, i) => (
                <motion.span
                  key={i}
                  initial={false}
                  animate={{ scale: i < filled[p] ? 1 : 0.8 }}
                  transition={softSpring}
                  className="h-3 w-3 rounded-full"
                  style={{ background: i < filled[p] ? colors[p] : 'rgba(34,37,46,.15)', boxShadow: i < filled[p] ? `0 0 8px ${colors[p]}` : undefined }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </FlatStage>
  )
}
