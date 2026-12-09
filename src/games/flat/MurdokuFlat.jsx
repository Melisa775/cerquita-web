import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'
import { FurnitureIcon, ROOM_COLORS } from '../MurdokuGame'

const BLOCKING = new Set(['table', 'plant', 'shelf'])
const src = (svg) => (svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : undefined)

/**
 * Murdoku on phones: the floor plan seen from above. Rooms keep their floor
 * colors with thick walls between them, furniture shows as icons and the
 * suspects as round portraits. Tap a cell like on the 3D plan.
 */
export default function MurdokuFlat({ state, onPick, insets }) {
  const { game, portraits, selected, canEdit, colors } = state
  const n = game.size
  const rooms = game.rooms
  const objects = new Map(game.objects.map((o) => [o.cell.join(','), o.kind]))
  const who = new Map(Object.entries(game.placed).map(([pid, v]) => [v.cell.join(','), { pid: Number(pid), ...v }]))
  const notes = new Set(game.notes.map(([r, c]) => `${r},${c}`))
  const rows = new Set()
  const cols = new Set()
  if (selected != null) {
    for (const [pid, v] of Object.entries(game.placed)) {
      if (Number(pid) === selected) continue
      rows.add(v.cell[0])
      cols.add(v.cell[1])
    }
  }
  const murderer = game.phase === 'round_over' ? game.result?.murderer : null
  const wall = (r, c, dr, dc) => {
    const rr = r + dr
    const cc = c + dc
    return rr < 0 || cc < 0 || rr >= n || cc >= n || rooms[rr][cc] !== rooms[r][c]
  }
  const side = 'min(100cqw, 100cqh)'

  return (
    <FlatStage insets={insets}>
      <div className="grid rounded-xl bg-[#4A3F3A] p-1 shadow-[0_18px_40px_-18px_rgba(34,37,46,.7)]" style={{ width: side, height: side, gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${n}, minmax(0, 1fr))` }}>
        {rooms.flatMap((row, r) =>
          row.map((k, c) => {
            const id = `${r},${c}`
            const obj = objects.get(id)
            const p = who.get(id)
            const can = canEdit && !BLOCKING.has(obj)
            const W = '3px solid #FBF7EF'
            const thin = '1px solid rgba(34,37,46,.14)'
            return (
              <button
                key={id}
                type="button"
                disabled={!can}
                onClick={() => can && onPick?.({ kind: 'cell', id })}
                className="relative flex items-center justify-center"
                style={{
                  background: ROOM_COLORS[k % ROOM_COLORS.length],
                  borderTop: wall(r, c, -1, 0) ? W : thin,
                  borderLeft: wall(r, c, 0, -1) ? W : thin,
                  borderBottom: wall(r, c, 1, 0) ? W : 'none',
                  borderRight: wall(r, c, 0, 1) ? W : 'none',
                }}
                aria-label={`Fila ${r + 1}, columna ${c + 1}`}
              >
                {(rows.has(r) || cols.has(c)) && <span className="pointer-events-none absolute inset-0 bg-ink/30" />}
                {obj && !p && (
                  <span className="pointer-events-none h-[70%] w-[70%] opacity-80">
                    <FurnitureIcon kind={obj} />
                  </span>
                )}
                {!p && notes.has(id) && <span className="pointer-events-none font-display text-[min(7cqw,7cqh)] font-extrabold leading-none text-[#C4473A]">×</span>}
                {p && (
                  <motion.img
                    key={`${p.pid}-${id}`}
                    src={src(portraits[p.pid])}
                    alt={game.people[p.pid]?.name ?? ''}
                    draggable="false"
                    initial={{ scale: 0.4, y: -10 }}
                    animate={{ scale: selected === p.pid ? 1.08 : 1, y: 0, rotate: murderer === p.pid ? [0, 360] : 0 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                    className="relative h-[86%] w-[86%] rounded-full bg-white"
                    style={{ boxShadow: `0 0 0 2px ${p.by ? colors[p.by] ?? '#FFFFFF' : '#FFFFFF'}${selected === p.pid ? ', 0 0 12px #F7C948' : ''}` }}
                  />
                )}
              </button>
            )
          }),
        )}
      </div>
    </FlatStage>
  )
}
