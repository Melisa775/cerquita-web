import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'
import { softSpring } from '../../lib/motion'

/** Ahorcado on phones: a drawn gallows and the word as letter tiles. */
const PARTS = [
  <line key="base" x1="10" y1="112" x2="70" y2="112" />,
  <line key="pole" x1="25" y1="112" x2="25" y2="8" />,
  <line key="beam" x1="25" y1="8" x2="72" y2="8" />,
  <line key="rope" x1="72" y1="8" x2="72" y2="22" />,
  <circle key="head" cx="72" cy="31" r="9" />,
  <line key="body" x1="72" y1="40" x2="72" y2="72" />,
  <line key="armL" x1="72" y1="48" x2="60" y2="62" />,
  <line key="armR" x1="72" y1="48" x2="84" y2="62" />,
  <line key="legL" x1="72" y1="72" x2="61" y2="92" />,
  <line key="legR" x1="72" y1="72" x2="83" y2="92" />,
]

export default function HangmanFlat({ state, insets }) {
  const total = PARTS.length
  const count = Math.min(total, total - state.lives + state.misses)
  const won = state.over && state.won
  const words = [[]]
  state.slots.forEach((s, i) => (s.char === ' ' ? words.push([]) : words.at(-1).push(i)))

  return (
    <FlatStage insets={insets}>
      <div className="flex h-full w-full flex-col items-center justify-center gap-4">
        <svg viewBox="0 0 100 120" className="max-h-[55%] w-auto flex-1" fill="none" strokeLinecap="round" strokeWidth="4" aria-hidden="true">
          {PARTS.map((part, i) => {
            const isBody = i >= 4
            const visible = i < count || (won && isBody)
            if (won && i === 3) return null // the rope comes off when they win
            return (
              <motion.g key={i} initial={false} animate={{ opacity: visible ? 1 : 0.08 }} transition={softSpring} stroke={isBody ? state.color ?? '#22252E' : '#6E4A2E'}>
                {part}
              </motion.g>
            )
          })}
        </svg>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 px-1">
          {words.map((line, li) => (
            <div key={li} className="flex gap-1">
              {line.map((i) => {
                const s = state.slots[i]
                if (!s.letter) return <span key={i} className="flex h-9 w-5 items-end justify-center font-display text-xl font-bold">{s.char}</span>
                const missed = state.over && !s.found
                const ghost = state.isSetter && !s.found && !state.over
                return (
                  <motion.span
                    key={`${i}-${s.found}`}
                    initial={s.found ? { rotateX: 90 } : false}
                    animate={{ rotateX: 0 }}
                    transition={softSpring}
                    className="flex h-9 w-7 items-center justify-center rounded-md font-display text-lg font-extrabold shadow-sm"
                    style={{
                      background: s.found ? '#F7F1E3' : ghost ? '#EFE8D8' : missed ? '#F4D9D6' : '#8A6440',
                      color: s.found ? '#22252E' : ghost ? '#B9B1A1' : missed ? 'var(--color-danger)' : 'transparent',
                    }}
                  >
                    {s.char ?? ''}
                  </motion.span>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </FlatStage>
  )
}
