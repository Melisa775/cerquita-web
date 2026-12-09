import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'
import { ARM, N, jailOrigin, laneCell, pathCell, toView, viewRotation } from '../../lib/parques'

const HOME = 71

/** Mix a CSS hex color with white (a = how much of the color). */
function tint(hex, a) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '')
  if (!m) return '#D9DBE0'
  const n = parseInt(m[1], 16)
  const mix = (v) => Math.round(255 + (v - 255) * a)
  return `rgb(${mix(n >> 16)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`
}

/**
 * Parqués on phones: the cross-shaped board seen from above, rotated like the
 * 3D one so your jail is at the bottom left. Tap a glowing pawn to move it.
 */
export default function ParquesFlat({ state, onPick, insets }) {
  const { game, me, colors, movable } = state
  const turns = viewRotation(game.arms[me] ?? 0)
  const view = (cell) => toView(cell, turns) // [row, column]
  const armOwner = Object.fromEntries(Object.entries(game.arms).map(([p, k]) => [k, p]))
  const armColor = (k, a) => (armOwner[k] ? tint(colors[armOwner[k]], a) : '#D9DBE0')
  const safe = new Set(game.safe)

  function spotOf(p, i) {
    const prog = game.pieces[p][i]
    if (prog === -1) {
      const [r0, c0] = jailOrigin(game.arms[p])
      const jailed = game.pieces[p].map((x, j) => (x === -1 ? j : null)).filter((j) => j !== null)
      const slot = jailed.indexOf(i)
      return [...view([r0 + 2.5 + Math.floor(slot / 2) * 2, c0 + 2.5 + (slot % 2) * 2]), 'jail']
    }
    if (prog === HOME) {
      const homeIdx = game.players.flatMap((q) => game.pieces[q].map((x, j) => (x === HOME ? `${q}-${j}` : null))).filter(Boolean).indexOf(`${p}-${i}`)
      const a = (homeIdx / 8) * Math.PI * 2
      return [9 + Math.sin(a) * 1.1, 9 + Math.cos(a) * 1.1, 'home']
    }
    if (prog >= 64) return [...view(laneCell(game.arms[p], prog - 64)), `l${game.arms[p]}-${prog - 64}`]
    return [...view(pathCell(game.squares[p][i])), `p${game.squares[p][i]}`]
  }

  const pawns = []
  const shared = new Map()
  for (const p of game.players) {
    game.pieces[p].forEach((_, i) => {
      const s = spotOf(p, i)
      pawns.push({ p, i, s })
      if (s[2] !== 'jail' && s[2] !== 'home') shared.set(s[2], [...(shared.get(s[2]) ?? []), `${p}-${i}`])
    })
  }

  const squares = []
  for (let idx = 0; idx < 4 * ARM; idx++) {
    const k = Math.floor(idx / ARM)
    const isExit = idx % ARM === 13
    const [r, c] = view(pathCell(idx))
    squares.push(
      <g key={`p${idx}`}>
        <rect x={c + 0.06} y={r + 0.06} width="0.88" height="0.88" rx="0.12" fill={isExit ? armColor(k, 0.6) : '#FFFDF7'} stroke="rgba(34,37,46,.12)" strokeWidth="0.04" />
        {safe.has(idx) && !isExit && <text x={c + 0.5} y={r + 0.78} fontSize="0.7" textAnchor="middle" fill="#C9B48A">★</text>}
      </g>,
    )
  }
  for (let k = 0; k < 4; k++) {
    for (let j = 0; j < 7; j++) {
      const [r, c] = view(laneCell(k, j))
      squares.push(<rect key={`l${k}-${j}`} x={c + 0.06} y={r + 0.06} width="0.88" height="0.88" rx="0.12" fill={armColor(k, 0.38)} />)
    }
  }
  const yards = [0, 1, 2, 3].map((k) => {
    const [r0, c0] = jailOrigin(k)
    const [ar, ac] = view([r0, c0])
    const [br, bc] = view([r0 + 7, c0 + 7])
    const top = Math.min(ar, br)
    const left = Math.min(ac, bc)
    return (
      <g key={`y${k}`}>
        <rect x={left + 0.3} y={top + 0.3} width="7.4" height="7.4" rx="0.6" fill={armOwner[k] ? armColor(k, 0.85) : '#D9DBE0'} />
        {armOwner[k] && (
          <text x={left + 4} y={top + 7.1} fontSize="0.9" fontWeight="800" textAnchor="middle" fill="#FFFFFF">
            {armOwner[k]}
          </text>
        )}
      </g>
    )
  })
  const side = 'min(100cqw, 100cqh)'

  return (
    <FlatStage insets={insets}>
      <div className="relative rounded-2xl bg-[#7A4E2D] p-1.5 shadow-[0_18px_40px_-18px_rgba(34,37,46,.7)]" style={{ width: side, height: side }}>
        <div className="relative h-full w-full rounded-xl bg-[#F4EBD7]">
          <svg viewBox={`0 0 ${N} ${N}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
            {yards}
            {squares}
            <g transform="translate(9.5 9.5)">
              {game.players.map((p, q) => (
                <path key={p} d="M0 0 L-1.45 -1.45 L1.45 -1.45 Z" transform={`rotate(${q * (360 / game.players.length)})`} fill={colors[p]} />
              ))}
            </g>
          </svg>
          {pawns.map(({ p, i, s }) => {
            const id = `${p}-${i}`
            const same = shared.get(s[2]) ?? [id]
            const n = same.indexOf(id)
            const off = same.length > 1 ? [(n % 2 ? 1 : -1) * 0.18, Math.floor(n / 2) * 0.22 - 0.11] : [0, 0]
            const [r, c] = [s[0] + off[1], s[1] + off[0]]
            const can = p === me && movable.has(i)
            return (
              <motion.button
                key={id}
                type="button"
                disabled={!can}
                onClick={() => can && onPick?.({ kind: 'piece', id: i })}
                initial={false}
                animate={{ left: `${((c + 0.5) / N) * 100}%`, top: `${((r + 0.5) / N) * 100}%`, scale: can ? [1, 1.18, 1] : 1 }}
                transition={{ left: { type: 'spring', stiffness: 160, damping: 20 }, top: { type: 'spring', stiffness: 160, damping: 20 }, scale: can ? { repeat: Infinity, duration: 1 } : {} }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
                style={{ width: `${(0.78 / N) * 100}%`, height: `${(0.78 / N) * 100}%`, background: colors[p], boxShadow: can ? '0 0 0 2px #F7C948, 0 0 10px #F7C948' : '0 0 0 1.5px rgba(34,37,46,.7), 0 1px 2px rgba(0,0,0,.4)', zIndex: can ? 2 : 1 }}
                aria-label={can ? `Mover ficha ${i + 1}` : `Ficha de ${p}`}
              />
            )
          })}
        </div>
      </div>
    </FlatStage>
  )
}
