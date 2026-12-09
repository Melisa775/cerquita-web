import { motion } from 'motion/react'
import { TERRAIN, TerrainArt, pips } from '../../lib/colonos'

const RES_EMOJI = { wood: '🌲', brick: '🧱', wool: '🐑', grain: '🌾', ore: '⛰️' }

/**
 * Colonos on phones: the island seen from above as flat hexes, with number
 * tokens, ports, pieces and the robber. Glowing targets are tappable and
 * report onPick(kind, id), like the 3D board.
 */
export default function ColonosFlat({ state, onPick }) {
  const { board, buildings, roads, colors, targets } = state
  const V = (i) => board.vertices[i]
  const corners = (h) =>
    board.vertices
      .filter(([x, y]) => Math.hypot(x - h.center[0], y - h.center[1]) < 1.08)
      .sort((a, b) => Math.atan2(a[1] - h.center[1], a[0] - h.center[0]) - Math.atan2(b[1] - h.center[1], b[0] - h.center[0]))
  const xs = board.vertices.map((v) => v[0])
  const ys = board.vertices.map((v) => v[1])
  const pad = 1.1
  const vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + pad * 2, Math.max(...ys) - Math.min(...ys) + pad * 2]
  const robberHex = board.robber != null ? board.hexes[board.robber] : null
  const robberAt = robberHex ? (robberHex.number ? [robberHex.center[0] - 0.02, robberHex.center[1] + 0.42] : robberHex.center) : null
  const pick = (kind, id) => onPick?.(kind, id)
  const t = targets?.ids?.length ? targets : null

  return (
    <div className="absolute inset-x-0 bottom-28 top-[4.75rem] flex items-center justify-center px-1">
      <svg viewBox={vb.join(' ')} className="h-full w-full" role="img" aria-label="Tablero de la isla">
        {board.ports.map((p, i) => {
          const [a, c] = p.vertices.map(V)
          const mx = (a[0] + c[0]) / 2
          const my = (a[1] + c[1]) / 2
          const len = Math.hypot(mx, my)
          const s = [mx + (mx / len) * 0.72, my + (my / len) * 0.72]
          const any = p.kind === '3:1'
          return (
            <g key={`port${i}`}>
              <line x1={a[0]} y1={a[1]} x2={s[0]} y2={s[1]} stroke="#9A6B3F" strokeWidth="0.07" />
              <line x1={c[0]} y1={c[1]} x2={s[0]} y2={s[1]} stroke="#9A6B3F" strokeWidth="0.07" />
              <circle cx={s[0]} cy={s[1]} r="0.34" fill="#FBF7EF" stroke="#9A6B3F" strokeWidth="0.05" />
              <text x={s[0]} y={s[1] + (any ? 0.1 : -0.02)} fontSize={any ? 0.26 : 0.22} textAnchor="middle" fontWeight="800" fill="#22252E">
                {any ? '3:1' : RES_EMOJI[p.kind]}
              </text>
              {!any && <text x={s[0]} y={s[1] + 0.22} fontSize="0.16" textAnchor="middle" fontWeight="800" fill="#22252E">2:1</text>}
            </g>
          )
        })}
        {board.hexes.map((h, i) => {
          const pts = corners(h)
          const hot = h.number === 6 || h.number === 8
          return (
            <motion.g key={i} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.03 }} style={{ transformOrigin: `${h.center[0]}px ${h.center[1]}px` }}>
              <polygon points={pts.map((p) => p.join(',')).join(' ')} fill={TERRAIN[h.terrain]?.fill ?? '#ccc'} stroke="#F4E6C4" strokeWidth="0.06" strokeLinejoin="round" />
              <g transform={`translate(${h.center[0]} ${h.center[1] - (h.number ? 0.32 : 0)}) scale(${h.number ? 0.5 : 0.7})`}>
                <TerrainArt terrain={h.terrain} />
              </g>
              {h.number && (
                <g>
                  <circle cx={h.center[0]} cy={h.center[1] + 0.22} r="0.3" fill="#E9DFC2" stroke="rgba(34,37,46,.25)" strokeWidth="0.02" />
                  <text x={h.center[0]} y={h.center[1] + 0.3} fontSize="0.26" textAnchor="middle" fontWeight="800" fill={hot ? '#C4473A' : '#22252E'}>
                    {h.number}
                  </text>
                  {Array.from({ length: pips(h.number) }, (_, k) => (
                    <circle key={k} cx={h.center[0] + (k - (pips(h.number) - 1) / 2) * 0.06} cy={h.center[1] + 0.4} r="0.02" fill={hot ? '#C4473A' : '#22252E'} />
                  ))}
                </g>
              )}
            </motion.g>
          )
        })}

        {Object.entries(roads).map(([e, owner]) => {
          const [a, c] = board.edges[Number(e)].map(V)
          const k = 0.2
          return <line key={`r${e}`} x1={a[0] + (c[0] - a[0]) * k} y1={a[1] + (c[1] - a[1]) * k} x2={c[0] - (c[0] - a[0]) * k} y2={c[1] - (c[1] - a[1]) * k} stroke={colors[owner] ?? '#888'} strokeWidth="0.14" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0.02px 0.02px rgba(0,0,0,.5))' }} />
        })}
        {Object.entries(buildings).map(([v, b]) => {
          const [x, y] = V(Number(v))
          const color = colors[b.owner] ?? '#888'
          return b.kind === 'city' ? (
            <path key={`b${v}`} d={`M${x - 0.2} ${y + 0.14} v-0.2 l0.1 -0.1 l0.1 0.1 h0.2 v0.2 z`} fill={color} stroke="#FFFFFF" strokeWidth="0.035" strokeLinejoin="round" />
          ) : (
            <path key={`b${v}`} d={`M${x - 0.12} ${y + 0.11} v-0.13 l0.12 -0.11 l0.12 0.11 v0.13 z`} fill={color} stroke="#FFFFFF" strokeWidth="0.035" strokeLinejoin="round" />
          )
        })}
        {robberAt && (
          <motion.g initial={false} animate={{ x: robberAt[0], y: robberAt[1] }} transition={{ type: 'spring', stiffness: 200, damping: 16 }}>
            <ellipse cx="0" cy="0.1" rx="0.13" ry="0.05" fill="#2A2D36" />
            <path d="M-0.09 0.1 Q-0.1 -0.08 0 -0.12 Q0.1 -0.08 0.09 0.1 Z" fill="#2A2D36" />
            <circle cx="0" cy="-0.17" r="0.07" fill="#2A2D36" />
          </motion.g>
        )}

        {t &&
          t.ids.map((id, i) => {
            if (t.kind === 'settlement' || t.kind === 'city') {
              const [x, y] = V(id)
              return (
                <g key={`t${id}`} onClick={() => pick(t.kind, id)} className="cursor-pointer">
                  <circle cx={x} cy={y} r="0.3" fill="transparent" />
                  <motion.circle cx={x} cy={y} r={t.kind === 'city' ? 0.24 : 0.15} fill="rgba(255,255,255,.35)" stroke="#FFFFFF" strokeWidth="0.05" animate={{ opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 1.1, delay: i * 0.05 }} />
                </g>
              )
            }
            if (t.kind === 'road') {
              const [a, c] = board.edges[id].map(V)
              return (
                <g key={`t${id}`} onClick={() => pick('road', id)} className="cursor-pointer">
                  <line x1={a[0]} y1={a[1]} x2={c[0]} y2={c[1]} stroke="transparent" strokeWidth="0.4" />
                  <motion.line x1={a[0] + (c[0] - a[0]) * 0.25} y1={a[1] + (c[1] - a[1]) * 0.25} x2={c[0] - (c[0] - a[0]) * 0.25} y2={c[1] - (c[1] - a[1]) * 0.25} stroke="#FFFFFF" strokeWidth="0.1" strokeLinecap="round" animate={{ opacity: [1, 0.4, 1] }} transition={{ repeat: Infinity, duration: 1.1, delay: i * 0.03 }} />
                </g>
              )
            }
            if (t.kind === 'robber') {
              const h = board.hexes[id]
              const pts = corners(h)
              return (
                <motion.polygon key={`t${id}`} onClick={() => pick('robber', id)} className="cursor-pointer" points={pts.map((p) => p.join(',')).join(' ')} fill="rgba(255,255,255,.18)" stroke="#FFFFFF" strokeWidth="0.07" animate={{ opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 1.1 }} />
              )
            }
            return null
          })}
      </svg>
    </div>
  )
}
