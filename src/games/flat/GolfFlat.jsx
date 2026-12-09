import { useEffect, useRef, useState } from 'react'
import { FlatStage } from '../../components/stage/flat'

const BALL_R = 2.2
const HOLE_R = 3.6
const PULL_MAX = 34

/**
 * Mini golf on phones: the course seen from above (100 × 150 units, the tee
 * at the bottom). Aim like the 3D one: press anywhere and pull back like a
 * slingshot. Shots replay from the server's path at 60 points per second.
 * Reports { kind: 'aim' }, { kind: 'shoot' } and { kind: 'shotDone' }.
 */
export default function GolfFlat({ state, onPick, insets }) {
  const { game, me, colors, rivalAim, canShoot } = state
  const course = game.course
  const svg = useRef(null)
  const drag = useRef(null)
  const lastSent = useRef(0)
  const [myAim, setMyAim] = useState(null)
  const [moving, setMoving] = useState(null) // { player, pos, sinking }
  const seen = useRef(game.lastShot?.id ?? null)
  const hole = useRef(game.hole)
  const pick = useRef(onPick)
  pick.current = onPick
  const lastShot = useRef(game.lastShot)
  lastShot.current = game.lastShot
  const shotId = game.lastShot?.id ?? null

  // play each new shot along its path
  useEffect(() => {
    if (game.hole !== hole.current) {
      hole.current = game.hole
      seen.current = game.lastShot?.id ?? null
      setMoving(null)
      return
    }
    const shot = lastShot.current
    if (!shot || shot.id === seen.current) return
    seen.current = shot.id
    let raf
    let t0
    const step = (t) => {
      t0 ??= t
      const i = Math.min(shot.path.length - 1, Math.floor(((t - t0) / 1000) * 60))
      const end = i === shot.path.length - 1
      setMoving({ player: shot.player, pos: shot.path[i], sinking: end && (shot.result === 'holed' || shot.result === 'water') })
      if (!end) raf = requestAnimationFrame(step)
      else {
        const wait = shot.result === 'holed' || shot.result === 'water' ? 420 : 0
        setTimeout(() => {
          setMoving(null)
          pick.current?.({ kind: 'shotDone', id: shot.id })
        }, wait)
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [shotId, game.hole]) // by id: every room update brings a new lastShot object

  const toCourse = (e) => {
    const m = svg.current?.getScreenCTM()
    if (!m) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return [p.x, p.y]
  }
  const aimFrom = (e) => {
    const p = toCourse(e)
    if (!p) return null
    const dx = drag.current.origin[0] - p[0]
    const dy = drag.current.origin[1] - p[1]
    return { angle: Math.atan2(dy, dx), power: Math.min(1, Math.hypot(dx, dy) / PULL_MAX) }
  }
  const onDown = (e) => {
    if (!canShoot || moving) return
    const origin = toCourse(e)
    if (!origin) return
    drag.current = { origin, aim: null }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onMove = (e) => {
    if (!drag.current) return
    const a = aimFrom(e)
    if (!a) return
    drag.current.aim = a
    setMyAim(a)
    const now = performance.now()
    if (now - lastSent.current > 60) {
      lastSent.current = now
      onPick?.({ kind: 'aim', ...a })
    }
  }
  const onUp = () => {
    if (!drag.current) return
    const a = drag.current.aim
    drag.current = null
    setMyAim(null)
    if (a && a.power >= 0.05) onPick?.({ kind: 'shoot', ...a })
    else onPick?.({ kind: 'aim', angle: 0, power: 0 })
  }

  const arrow = (from, a, color) => {
    const len = 6 + a.power * 34
    const hue = 120 - a.power * 120
    const [bx, by] = from
    const tx = bx + Math.cos(a.angle) * len
    const ty = by + Math.sin(a.angle) * len
    return (
      <g pointerEvents="none">
        <line x1={bx} y1={by} x2={tx} y2={ty} stroke={`hsl(${hue} 85% 55%)`} strokeWidth="1.6" strokeDasharray="2 1.6" strokeLinecap="round" />
        <circle cx={tx} cy={ty} r="1.8" fill={color} stroke="white" strokeWidth="0.6" />
      </g>
    )
  }
  const shownAim = myAim ?? (rivalAim && rivalAim.power > 0 && game.turn && game.turn !== me && !moving ? rivalAim : null)
  const aimer = myAim ? me : game.turn
  const outline = course.walls[0].map(([x, y]) => `${x},${y}`).join(' ')
  const [hx, hy] = course.hole

  return (
    <FlatStage insets={insets}>
      <svg
        ref={svg}
        viewBox="-4 -4 108 158"
        className="h-full max-w-full touch-none select-none"
        style={{ aspectRatio: '108 / 158' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        role="img"
        aria-label={`Hoyo ${game.hole + 1}`}
      >
        <defs>
          <pattern id="golf-stripes" width="24" height="24" patternUnits="userSpaceOnUse">
            <rect width="24" height="12" fill="#79C459" />
            <rect y="12" width="24" height="12" fill="#6DB94E" />
          </pattern>
          <pattern id="golf-water" width="10" height="8" patternUnits="userSpaceOnUse">
            <rect width="10" height="8" fill="#3BA3DB" />
            <path d="M0 5 Q2.5 3 5 5 T10 5" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect x="-4" y="-4" width="108" height="158" rx="6" fill="#3F6E3A" />
        <polygon points={outline} fill="url(#golf-stripes)" />
        {(course.slopes ?? []).map(([x, y, w, h, ax, ay], i) => {
          const deg = (Math.atan2(ay, ax) * 180) / Math.PI
          return (
            <g key={`s${i}`}>
              <rect x={x} y={y} width={w} height={h} fill="#2E6B2A" opacity="0.35" />
              <text x={x + w / 2} y={y + h / 2} fontSize="7" fill="#1E4B1B" opacity="0.7" textAnchor="middle" dominantBaseline="central" transform={`rotate(${deg} ${x + w / 2} ${y + h / 2})`}>
                ›››
              </text>
            </g>
          )
        })}
        {(course.sand ?? []).map(([x, y, w, h], i) => <rect key={`d${i}`} x={x} y={y} width={w} height={h} rx="3" fill="#EBD9A6" />)}
        {(course.water ?? []).map(([x, y, w, h], i) => <rect key={`w${i}`} x={x} y={y} width={w} height={h} rx="1.5" fill="url(#golf-water)" />)}
        {(course.portals ?? []).map(([ax, ay, bx, by], i) => (
          <g key={`p${i}`}>
            <circle cx={ax} cy={ay} r="3.8" fill="#3B1F66" opacity="0.75" stroke="#9B6BDB" strokeWidth="1" />
            <circle cx={bx} cy={by} r="3.8" fill="none" stroke="#9B6BDB" strokeWidth="0.8" strokeDasharray="1.5 1" />
          </g>
        ))}
        {(course.bumpers ?? []).map(([x, y, r], i) => <circle key={`b${i}`} cx={x} cy={y} r={r} fill="#E15A4A" stroke="#FFFFFF" strokeWidth="1" />)}
        {course.walls.map((line, i) => (
          <polyline key={`l${i}`} points={line.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="#8A5A33" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        ))}
        <rect x={course.tee[0] - 4} y={course.tee[1] - 2.5} width="8" height="5" rx="1" fill="#4F8A3E" opacity="0.8" />
        <circle cx={hx} cy={hy} r={HOLE_R + 0.8} fill="#4B8A39" />
        <circle cx={hx} cy={hy} r={HOLE_R} fill="#141A16" />
        <line x1={hx} y1={hy} x2={hx} y2={hy - 14} stroke="#F7F5EF" strokeWidth="0.7" />
        <path d={`M${hx} ${hy - 14} l7 2.5 l-7 2.5 z`} fill="#E15A4A" />

        {shownAim && aimer && game.balls[aimer] && arrow(game.balls[aimer], shownAim, colors[aimer])}

        {game.players.map((p) => {
          const isMoving = moving?.player === p
          if (!isMoving && game.done[p]) return null
          const [x, y] = isMoving ? moving.pos : game.balls[p] ?? course.tee
          return (
            <circle
              key={p}
              cx={x}
              cy={y}
              r={BALL_R}
              fill={colors[p]}
              stroke="white"
              strokeWidth="0.8"
              style={{ transition: isMoving ? 'r .35s, opacity .35s' : undefined, opacity: isMoving && moving.sinking ? 0.3 : 1 }}
              pointerEvents="none"
            />
          )
        })}
      </svg>
    </FlatStage>
  )
}
