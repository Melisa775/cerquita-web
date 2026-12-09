import { AnimatePresence, motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'

const LOOKS = { rat: '🐀', goblin: '👺', wolf: '🐺', skeleton: '💀', cultist: '🧙', slime: '🟢', spider: '🕷️', ogre: '👹', lich: '☠️', dragon: '🐉' }
const CLASSES = { guerrero: '⚔️', mago: '🔮', picaro: '🗡️', clerigo: '✨' }
const PROPS = { chest: '🧰', sneak: '🧰', trap: '⚠️', altar: '🕯️', sign: '📜', bridge: '🌉', camp: '🔥' }

const bounds = (r) => {
  const [x, z] = r.pos
  const [w, d] = r.size
  return { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, cx: x, cz: z, w, d }
}

function Bar({ hp, max, color }) {
  const pct = Math.max(0, Math.min(1, hp / max))
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-black/40">
      <motion.span className="block h-full rounded-full" initial={false} animate={{ width: `${pct * 100}%` }} style={{ background: color ?? (pct > 0.5 ? '#5BC46A' : pct > 0.25 ? '#F2B53A' : '#E15A4A') }} />
    </span>
  )
}

function Figure({ icon, name, hp, max, color, down, turn, target, onTap, big }) {
  return (
    <motion.button
      type="button"
      disabled={!onTap}
      onClick={onTap}
      layout
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: target ? [1, 1.08, 1] : 1, opacity: down ? 0.45 : 1, rotate: down ? 90 : 0 }}
      transition={target ? { repeat: Infinity, duration: 0.9 } : { type: 'spring', stiffness: 380, damping: 22 }}
      className="flex w-16 flex-col items-center gap-0.5 rounded-xl p-1"
      style={{ boxShadow: target ? `0 0 0 2px ${target}, 0 0 12px ${target}` : turn ? '0 0 0 2px #FFD34D, 0 0 10px #FFB800' : undefined, background: 'rgba(255,255,255,.06)' }}
    >
      <span className={big ? 'text-4xl' : 'text-3xl'} style={color ? { filter: `drop-shadow(0 0 3px ${color})` } : undefined}>{icon}</span>
      <span className="w-full truncate text-center text-[9px] font-bold leading-3 text-white" style={color ? { color } : undefined}>{name}</span>
      <Bar hp={hp} max={max} />
    </motion.button>
  )
}

/**
 * Mazmorras on phones: a small map of the rooms you've seen in the corner
 * and the current room as a lit stone floor with its monsters (top) and the
 * heroes (bottom). Doors are buttons; when a spell or attack needs a target,
 * the possible ones pulse. Same picks as the 3D dungeon.
 */
export default function MazmorrasFlat({ state, onPick, insets }) {
  const { game, colors, canMove, canFeature, targeting } = state
  const room = game.rooms.find((r) => r.id === game.room)
  const heroes = game.heroes.filter((h) => h.cls)
  const monsters = game.monsters
  const near = new Set()
  for (const r of game.rooms) if (r.visited) r.exits.forEach((e) => near.add(e))
  const shown = game.rooms.filter((r) => r.visited || near.has(r.id))
  const all = shown.map(bounds)
  const minX = Math.min(...all.map((b) => b.x0)) - 0.5
  const maxX = Math.max(...all.map((b) => b.x1)) + 0.5
  const minZ = Math.min(...all.map((b) => b.z0)) - 0.5
  const maxZ = Math.max(...all.map((b) => b.z1)) + 0.5
  const roll = game.lastRoll

  return (
    <FlatStage insets={insets} className="!px-1">
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[1.6rem] bg-[#1C1A22] p-2">
        {/* the room */}
        <div className="relative flex min-h-0 flex-1 flex-col justify-between rounded-2xl border-4 border-[#4B4655] bg-[radial-gradient(circle_at_50%_45%,#6B6370,#3A3540_75%)] p-2">
          <p className="text-center text-xs font-bold text-white/80">{room?.name ?? ''}</p>
          <div className="flex flex-wrap items-start justify-center gap-1.5">
            <AnimatePresence>
              {monsters.map((m) => (
                <Figure
                  key={m.id}
                  icon={LOOKS[m.look] ?? '👾'}
                  name={m.name}
                  hp={m.hp}
                  max={m.maxHp}
                  big={m.boss}
                  down={m.hp <= 0}
                  turn={game.turn === m.id}
                  target={targeting === 'monster' && m.hp > 0 ? '#FF5A4D' : null}
                  onTap={targeting === 'monster' && m.hp > 0 ? () => onPick?.({ kind: 'monster', id: m.id }) : undefined}
                />
              ))}
            </AnimatePresence>
          </div>
          {room?.feature && (
            <motion.button
              type="button"
              disabled={!canFeature}
              onClick={() => canFeature && onPick?.({ kind: 'feature', id: game.room })}
              animate={canFeature ? { scale: [1, 1.06, 1] } : { scale: 1 }}
              transition={canFeature ? { repeat: Infinity, duration: 1.2 } : undefined}
              className="mx-auto flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white"
              style={{ background: canFeature ? 'rgba(247,201,72,.25)' : 'rgba(255,255,255,.08)', boxShadow: canFeature ? '0 0 0 2px #F7C948' : undefined, opacity: room.feature.done ? 0.5 : 1 }}
            >
              <span className="text-lg">{PROPS[room.feature.kind] ?? '❓'}</span>
              {room.feature.label}
            </motion.button>
          )}
          <div className="flex flex-wrap items-end justify-center gap-1.5">
            {heroes.map((h) => (
              <Figure
                key={h.name}
                icon={CLASSES[h.cls] ?? '🧝'}
                name={h.name}
                hp={h.hp}
                max={h.maxHp}
                color={colors[h.name]}
                down={h.down}
                turn={game.turn === h.name}
                target={targeting === 'hero' ? '#FF8FB1' : null}
                onTap={targeting === 'hero' ? () => onPick?.({ kind: 'hero', id: h.name }) : undefined}
              />
            ))}
          </div>
          <AnimatePresence>
            {roll && (
              <motion.div
                key={roll.id}
                initial={{ scale: 0.2, rotate: -200, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: [0, 1, 1, 0] }}
                transition={{ duration: 3.4, times: [0, 0.1, 0.85, 1] }}
                className="pointer-events-none absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center bg-[#E8E2D4] font-display text-xl font-extrabold"
                style={{ clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)', color: roll.ok ? '#2E8B57' : '#C4473A' }}
              >
                {roll.natural}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* doors */}
        {canMove && room && (
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            {room.exits.map((id) => {
              const ex = game.rooms.find((r) => r.id === id)
              return (
                <button key={id} type="button" onClick={() => onPick?.({ kind: 'exit', id })} className="rounded-full bg-[#F7C948] px-3 py-1.5 text-xs font-bold text-ink shadow">
                  🚪 {ex?.visited ? ex.name : '¿?'}
                </button>
              )
            })}
          </div>
        )}

        {/* map */}
        <svg viewBox={`${minX} ${minZ} ${maxX - minX} ${maxZ - minZ}`} className="absolute left-3 top-3 h-14 w-20 rounded-md bg-black/40 p-0.5" aria-label="Mapa">
          {shown.map((r) => {
            const b = bounds(r)
            const here = r.id === game.room
            return <rect key={r.id} x={b.x0} y={b.z0} width={b.w} height={b.d} rx="0.3" fill={here ? '#F7C948' : r.visited ? '#8C8496' : 'rgba(140,132,150,.3)'} stroke={r.visited ? 'none' : '#8C8496'} strokeDasharray="0.4 0.3" strokeWidth="0.15" />
          })}
        </svg>
      </div>
    </FlatStage>
  )
}
