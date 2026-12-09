import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'
import { areNeighbors } from '../../lib/boggle'

/**
 * Enredo de letras on phones: a flat grid of dice. Same gestures as the 3D
 * box: drag across neighbors (or tap them one by one and tap the last one
 * again to send). Reports { kind: 'path' } and { kind: 'submit' } like it.
 */
export default function BoggleFlat({ state, onPick, insets }) {
  const { board, size, path, color, interactive, round } = state
  const shown = useRef(path)
  const drag = useRef({ active: false, moved: false, submitOnUp: false })
  const box = useRef(null)
  useEffect(() => {
    shown.current = path
  }, [path])

  const setPath = (p) => {
    shown.current = p
    onPick?.({ kind: 'path', path: p })
  }
  const idxAt = (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-idx]')
    return el && box.current?.contains(el) ? Number(el.dataset.idx) : null
  }
  const onDown = (e) => {
    if (!interactive) return
    const idx = idxAt(e)
    if (idx == null) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const p = shown.current
    const last = p.at(-1)
    drag.current = { active: true, moved: false, submitOnUp: false }
    if (idx === last && p.length) drag.current.submitOnUp = true
    else if (p.includes(idx)) setPath(p.slice(0, p.indexOf(idx) + 1))
    else if (p.length && areNeighbors(last, idx, size)) setPath([...p, idx])
    else setPath([idx])
  }
  const onMove = (e) => {
    if (!drag.current.active) return
    const idx = idxAt(e)
    const p = shown.current
    const last = p.at(-1)
    if (idx == null || idx === last) return
    if (p.length >= 2 && idx === p.at(-2)) {
      setPath(p.slice(0, -1))
      drag.current.moved = true
    } else if (!p.includes(idx) && areNeighbors(last, idx, size)) {
      // only count it when the finger is well inside the die, so diagonals don't grab a side
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-idx]')
      const r = el.getBoundingClientRect()
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height
      if (dx * dx + dy * dy > 0.16) return
      setPath([...p, idx])
      drag.current.moved = true
      drag.current.submitOnUp = false
    }
  }
  const onUp = () => {
    const { active, moved, submitOnUp } = drag.current
    drag.current.active = false
    if (active && (moved || submitOnUp) && shown.current.length > 1) onPick?.({ kind: 'submit', path: shown.current })
  }

  const on = new Set(path)
  const side = 'min(100cqw, 100cqh)'
  const centers = path.map((i) => [((i % size) + 0.5) * (100 / size), (Math.floor(i / size) + 0.5) * (100 / size)])

  return (
    <FlatStage insets={insets}>
      <div
        ref={box}
        className="relative touch-none select-none rounded-3xl bg-[#8A6440] p-2 shadow-[0_18px_40px_-18px_rgba(34,37,46,.7)]"
        style={{ width: side, height: side }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div className="grid h-full w-full gap-1.5" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${size}, minmax(0, 1fr))` }}>
          {board.map((t, i) => (
            <motion.div
              key={`${round}-${i}`}
              data-idx={i}
              initial={{ scale: 0.4, rotate: (i * 47) % 90 - 45, opacity: 0 }}
              animate={{ scale: on.has(i) ? 1.06 : 1, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18, delay: on.size ? 0 : (i % 7) * 0.03 }}
              className="flex items-center justify-center rounded-xl font-display font-extrabold shadow-[0_3px_0_rgba(0,0,0,.25)]"
              style={{ background: on.has(i) ? color : '#F7F1E3', color: on.has(i) ? '#FFFFFF' : '#22252E', fontSize: `calc(${side} / ${size} * ${t.length > 1 ? 0.32 : 0.45})` }}
            >
              {t.length > 1 ? t[0].toUpperCase() + t.slice(1).toLowerCase() : t.toUpperCase()}
            </motion.div>
          ))}
        </div>
        {centers.length > 1 && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)]">
            <polyline points={centers.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke={color} strokeOpacity="0.55" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 10 }} />
          </svg>
        )}
      </div>
    </FlatStage>
  )
}
