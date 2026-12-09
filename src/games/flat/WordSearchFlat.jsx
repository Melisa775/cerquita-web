import { useEffect, useRef, useState } from 'react'
import { FlatStage } from '../../components/stage/flat'

const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1]

/** Straight line (row, column or diagonal) from start toward cell, inside the grid. */
function snap(start, cell, size) {
  let dr = cell[0] - start[0]
  let dc = cell[1] - start[1]
  if (Math.abs(dr) > 2 * Math.abs(dc)) dc = 0
  else if (Math.abs(dc) > 2 * Math.abs(dr)) dr = 0
  else {
    const d = Math.max(Math.abs(dr), Math.abs(dc))
    dr = Math.sign(dr) * d
    dc = Math.sign(dc) * d
  }
  let steps = Math.max(Math.abs(dr), Math.abs(dc))
  const sr = Math.sign(dr)
  const sc = Math.sign(dc)
  while (steps > 0) {
    const r = start[0] + sr * steps
    const c = start[1] + sc * steps
    if (r >= 0 && r < size && c >= 0 && c < size) return [r, c]
    steps -= 1
  }
  return start
}

/**
 * Sopa de letras on phones: a flat sheet of letters. Same gestures as the 3D
 * desk: drag from the first letter to the last (or tap both ends). Reports
 * { kind: 'select' } while choosing and { kind: 'mark' } to try a word.
 */
export default function WordSearchFlat({ state, onPick, insets }) {
  const { grid, size, round, found, missing, selecting, colors, me, interactive } = state
  const box = useRef(null)
  const drag = useRef(null)
  const sent = useRef(null)
  const [mine, setMine] = useState(null)
  const [anchor, setAnchor] = useState(null)
  useEffect(() => {
    setMine(null)
    setAnchor(null)
    drag.current = null
  }, [round])

  const cellAt = (e) => {
    const r = box.current.getBoundingClientRect()
    const c = Math.floor(((e.clientX - r.left) / r.width) * size)
    const rr = Math.floor(((e.clientY - r.top) / r.height) * size)
    if (c < -1 || c > size || rr < -1 || rr > size) return null
    return [Math.min(size - 1, Math.max(0, rr)), Math.min(size - 1, Math.max(0, c))]
  }
  const share = (start, end) => {
    const k = start ? `${start}-${end}` : 'none'
    if (sent.current === k) return
    sent.current = k
    onPick?.({ kind: 'select', start, end })
  }
  const markWord = (start, end) => {
    setMine(null)
    setAnchor(null)
    sent.current = 'none'
    onPick?.({ kind: 'mark', start, end })
  }
  const onDown = (e) => {
    if (!interactive) return
    const cell = cellAt(e)
    if (!cell) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    if (anchor && !same(anchor, cell)) return markWord(anchor, snap(anchor, cell, size))
    drag.current = { start: cell, end: cell, moved: false }
    setMine({ start: cell, end: cell })
    share(cell, cell)
  }
  const onMove = (e) => {
    const d = drag.current
    if (!d) return
    const cell = cellAt(e)
    if (!cell) return
    const end = snap(d.start, cell, size)
    if (same(end, d.end)) return
    d.end = end
    d.moved = d.moved || !same(end, d.start)
    setMine({ start: d.start, end })
    share(d.start, end)
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (d.moved && !same(d.start, d.end)) markWord(d.start, d.end)
    else if (anchor && same(anchor, d.start)) {
      setAnchor(null) // tapping the same letter again cancels
      setMine(null)
      share(null, null)
    } else {
      setAnchor(d.start)
      setMine(null)
    }
  }

  const unit = 100 / size
  const capsule = (start, end, color, opacity, key) => {
    const x1 = (start[1] + 0.5) * unit
    const y1 = (start[0] + 0.5) * unit
    const x2 = (end[1] + 0.5) * unit
    const y2 = (end[0] + 0.5) * unit
    return <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeOpacity={opacity} strokeWidth={unit * 0.78} strokeLinecap="round" />
  }
  const sel = mine ?? (anchor ? { start: anchor, end: anchor } : null)
  const side = 'min(100cqw, 100cqh)'

  return (
    <FlatStage insets={insets}>
      <div
        ref={box}
        className="relative touch-none select-none rounded-2xl bg-[#FBF8F1] shadow-[0_18px_40px_-18px_rgba(34,37,46,.6)]"
        style={{ width: side, height: side }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full">
          {Object.entries(found).map(([w, f]) => capsule(f.cells[0], f.cells.at(-1), colors[f.player], 0.42, `f-${w}`))}
          {missing.map((m) => capsule(m.cells[0], m.cells.at(-1), '#8A8E99', 0.3, `m-${m.word}`))}
          {Object.entries(selecting).map(([p, s]) => (p !== me && s?.start ? capsule(s.start, s.end, colors[p], 0.22, `s-${p}`) : null))}
          {sel && capsule(sel.start, sel.end, colors[me], 0.5, 'mine')}
        </svg>
        <div className="relative grid h-full w-full" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {grid.flatMap((row, r) =>
            [...row].map((ch, c) => (
              <span key={`${r}-${c}`} className="flex items-center justify-center font-display font-bold uppercase text-ink" style={{ fontSize: `calc(${side} / ${size} * 0.55)` }}>
                {ch}
              </span>
            )),
          )}
        </div>
      </div>
    </FlatStage>
  )
}
