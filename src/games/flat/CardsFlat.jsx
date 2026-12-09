import { AnimatePresence, motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'
import { softSpring } from '../../lib/motion'

/**
 * One big card at a time (Caras y gestos, Más cerca) on phones: the card in
 * the middle of the table, with the "passed" and "guessed" counts beside it.
 */
export default function CardsFlat({ state, insets }) {
  const { key, text, label, sub, bg, ink, faceDown, back, result, hits, passes, table } = state
  const w = 'min(78cqw, 62cqh)'
  return (
    <FlatStage insets={insets}>
      <div className="absolute inset-1 rounded-[1.6rem]" style={{ background: table, boxShadow: 'inset 0 0 0 6px #6B4A33' }} />
      <Pile side="left" count={passes} label="Pasadas" />
      <Pile side="right" count={hits} label="Adivinadas" />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={key}
          className="relative flex flex-col items-center justify-center rounded-3xl p-5 text-center shadow-[0_20px_40px_-18px_rgba(0,0,0,.7)]"
          style={{ width: w, aspectRatio: '3 / 4', maxHeight: '92cqh', background: faceDown ? back?.color : bg, color: faceDown ? '#FFFFFF' : ink }}
          initial={{ y: -60, rotateY: 180, opacity: 0 }}
          animate={{ y: 0, rotateY: 0, opacity: 1 }}
          exit={{ x: result === 'pass' ? -260 : 260, rotate: result === 'pass' ? -18 : 18, opacity: 0 }}
          transition={softSpring}
        >
          {faceDown ? (
            <>
              <span className="font-display text-7xl font-extrabold opacity-90">{back?.word ?? '?'}</span>
              {text && <span className="absolute bottom-5 inset-x-4 text-base font-semibold opacity-90">{text}</span>}
            </>
          ) : (
            <>
              {label && <span className="absolute left-4 top-4 text-xs font-bold uppercase tracking-wide opacity-80">{label}</span>}
              <span className="font-display text-[min(8cqw,5cqh)] font-extrabold leading-tight">{text}</span>
              {sub && <span className="absolute bottom-4 inset-x-4 text-sm opacity-80">{sub}</span>}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </FlatStage>
  )
}

function Pile({ side, count, label }) {
  if (!count) return null
  return (
    <div className={`absolute bottom-3 ${side === 'left' ? 'left-3' : 'right-3'} z-10 flex flex-col items-center rounded-2xl bg-white/90 px-2.5 py-1 text-ink shadow`}>
      <span className="font-display text-lg font-extrabold tabular-nums">{count}</span>
      <span className="text-[10px] font-semibold uppercase">{label}</span>
    </div>
  )
}
