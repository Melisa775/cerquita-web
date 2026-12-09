import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'
import { softSpring } from '../../lib/motion'

/** Color de memoria on phones: paint swatches instead of 3D cans. */
export default function ColorFlat({ state, insets }) {
  if (state.phase !== 'reveal') {
    return (
      <FlatStage insets={insets}>
        <div className="relative" style={{ width: 'min(70cqw, 80cqh)', height: 'min(70cqw, 80cqh)' }}>
          <div className="absolute inset-0 rounded-full shadow-[0_18px_40px_-18px_rgba(34,37,46,.6)]" style={{ background: state.mine, boxShadow: `0 0 0 8px ${state.ring ?? '#22252E'}` }} />
          {state.sent && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={softSpring} className="absolute -right-1 -top-1 rounded-full bg-ink px-3 py-1 text-sm font-bold text-white">
              ✓ Enviado
            </motion.span>
          )}
        </div>
      </FlatStage>
    )
  }
  const size = 'min(26cqw, 34cqh)'
  return (
    <FlatStage insets={insets}>
      <div className="flex h-full w-full flex-col items-center justify-center gap-4">
        <div className="flex flex-col items-center gap-1">
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={softSpring} className="rounded-full shadow-lg" style={{ background: state.target, width: `calc(${size} * 1.3)`, height: `calc(${size} * 1.3)`, boxShadow: '0 0 0 6px #22252E' }} />
          <span className="mt-2 rounded-full bg-paper/90 px-2.5 py-0.5 text-xs font-bold">El color</span>
        </div>
        <div className="flex flex-wrap justify-center gap-4">
          {state.guesses.map((g, i) => (
            <motion.div key={g.name} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...softSpring, delay: 0.2 + i * 0.15 }} className="flex flex-col items-center gap-1">
              <div className="rounded-full" style={{ background: g.color ?? 'repeating-linear-gradient(45deg,#ddd 0 6px,#eee 6px 12px)', width: size, height: size, boxShadow: `0 0 0 5px ${g.ring}` }} />
              <span className="mt-1.5 rounded-full bg-paper/90 px-2 py-0.5 text-xs font-semibold" style={{ color: g.ring }}>{g.name}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </FlatStage>
  )
}
