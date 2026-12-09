/**
 * Pinturillo in a 3D artist's corner: the drawing sits on an easel and the
 * drawer paints straight onto it. Tools, the guess box and the word float
 * over the stage.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { AnimatedNumber, softSpring, spring } from '../lib/motion'
import DrawingCanvas from '../components/DrawingCanvas'
import TimerBar from '../components/TimerBar'
import { EndActions, winnerTitle } from '../components/EndActions'
import Stage3D from '../components/stage/Stage3D'
import { useIsPhone } from '../components/stage/flat'
import { Plates, StageLayout, useViewKeys } from '../components/stage/hud'
import { cssColor } from '../lib/three/kit'

const load = () => import('../lib/three/pinturillo3d.js')

const PALETTE = ['#22252E', '#8A8E99', '#E04848', '#F08A2E', '#F2C230', '#3E9460', '#0F6E6A', '#3B7DC4', '#6B4FA0', '#E87AA8', '#8A5A3B']
const SIZES = [4, 10, 24]
const ERASER = '#FFFFFF'

export default function PinturilloGame({ room, me, send, colorOf, error, errorId, subscribe }) {
  const game = room.game
  if (game.phase === 'finished') return <Final game={game} me={me} send={send} colorOf={colorOf} />
  return <Play game={game} me={me} send={send} colorOf={colorOf} error={error} errorId={errorId} subscribe={subscribe} />
}
PinturilloGame.showsErrors = true

/** Seconds left in the turn, based on what the server reported. */
function useTurnLeft(game) {
  const [left, setLeft] = useState(null)
  useEffect(() => {
    if (game.turnEndsInMs == null) {
      setLeft(null)
      return
    }
    const deadline = Date.now() + game.turnEndsInMs
    const tick = () => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [game.turnEndsInMs, game.phase, game.turn])
  return left
}

function Play({ game, me, send, colorOf, error, errorId, subscribe }) {
  const left = useTurnLeft(game)
  const isDrawer = game.drawer === me
  const drawing = game.phase === 'drawing'
  const [tool, setTool] = useState({ color: PALETTE[0], size: SIZES[1] })
  const [flash, setFlash] = useState(null)
  const seen = useRef(errorId)
  const buffer = useRef({ id: null, points: [] })
  const flushTimer = useRef(null)
  // The drawer doesn't get their own events back: undo and clear are applied right here
  const localBus = useRef(new Set())
  const localSubscribe = useCallback((fn) => {
    localBus.current.add(fn)
    return () => localBus.current.delete(fn)
  }, [])
  const emit = (ev) => localBus.current.forEach((fn) => fn(ev))

  useEffect(() => {
    if (errorId === seen.current) return
    seen.current = errorId
    if (error) setFlash(error)
  }, [errorId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!flash) return
    const id = setTimeout(() => setFlash(null), 2200)
    return () => clearTimeout(id)
  }, [flash])

  useEffect(() => setFlash(null), [game.turn]) // a "¡casi!" doesn't carry over to the next turn

  // Points are sent in small batches so the connection isn't flooded
  function flush() {
    clearTimeout(flushTimer.current)
    flushTimer.current = null
    const b = buffer.current
    if (b.id && b.points.length) send({ type: 'pz_points', id: b.id, points: b.points })
    b.points = []
  }

  const canvasTool = isDrawer && drawing ? tool : null

  // the drawing canvas lives off screen; the 3D easel shows it and passes the strokes to it
  const paperBox = useRef(null)
  const [surface, setSurface] = useState(null)
  useLayoutEffect(() => setSurface(paperBox.current?.querySelector('canvas') ?? null), [])
  const stageRef = useRef(null)
  const phone = useIsPhone() // phones draw straight on the flat canvas, no 3D easel
  useViewKeys(stageRef)
  const frame = useMemo(() => cssColor(colorOf(game.drawer)), [colorOf, game.drawer])
  const state = useMemo(() => (surface ? { surface, canDraw: !!canvasTool, frame, turn: game.turn } : null), [surface, canvasTool, frame, game.turn])

  const plates = Object.entries(game.scores).map(([p, n]) => ({
    name: p,
    you: p === me,
    color: colorOf(p),
    value: n,
    max: 0,
    stats: p === game.drawer ? 'Dibuja' : 'Adivina',
    active: p === game.drawer,
  }))

  return (
    <StageLayout
      stageRef={phone ? undefined : stageRef}
      sky="linear-gradient(#F5EFE7, #E1D3C2)"
      stage={
        <>
          {!phone && <Stage3D ref={stageRef} load={load} state={state} label="Caballete con el dibujo en 3D" />}
          <div
            ref={paperBox}
            aria-hidden={phone ? undefined : 'true'}
            className={phone ? 'absolute inset-x-3 top-[4.5rem] rounded-[1.25rem] p-1.5 shadow-[0_18px_40px_-18px_rgba(34,37,46,.6)]' : 'pointer-events-none fixed -left-[9999px] top-0 w-[800px]'}
            style={phone ? { background: frame } : undefined}
          >
            <DrawingCanvas
              strokes={game.strokes}
              subscribe={isDrawer ? localSubscribe : subscribe}
              tool={canvasTool}
              onStroke={(s) => {
                flush()
                buffer.current = { id: s.id, points: [] }
                send({ type: 'pz_stroke', id: s.id, color: s.color, size: s.size, points: s.points })
              }}
              onPoints={(id, p) => {
                buffer.current.points.push(p)
                if (!flushTimer.current) flushTimer.current = setTimeout(flush, 50)
              }}
              onEnd={flush}
            />
          </div>
        </>
      }
      top={
        <>
          <Plates players={plates} />
          <div className="min-w-0 max-w-[60%] rounded-2xl bg-paper/90 px-3 py-1.5 shadow-sm backdrop-blur">
            <WordBar game={game} me={me} left={left} colorOf={colorOf} />
          </div>
        </>
      }
      bottom={
        <div className="pointer-events-auto flex w-full max-w-2xl flex-col items-center gap-2">
          {game.phase === 'choosing' && <Choosing game={game} me={me} left={left} send={send} colorOf={colorOf} />}
          {game.phase === 'turn_over' && <TurnOver game={game} me={me} left={left} send={send} colorOf={colorOf} />}
          {isDrawer && drawing && (
            <Tools
              tool={tool}
              setTool={setTool}
              onUndo={() => {
                flush()
                send({ type: 'pz_undo' })
                emit({ kind: 'undo' })
              }}
              onClear={() => {
                flush()
                send({ type: 'pz_clear' })
                emit({ kind: 'clear' })
              }}
            />
          )}
          <GuessBox game={game} me={me} send={send} colorOf={colorOf} flash={flash} />
        </div>
      }
      aside={<Chat game={game} me={me} colorOf={colorOf} />}
    />
  )
}

/** The guess input, over the bottom of the stage (so it's at hand on phones too). */
function GuessBox({ game, me, send, colorOf, flash }) {
  const [text, setText] = useState('')
  const canGuess = game.phase === 'drawing' && game.drawer !== me && game.players.includes(me)
  if (!canGuess) return null
  return (
    <div className="w-full max-w-md">
      <motion.p
        key={flash ?? 'none'}
        className="mb-1 min-h-5 text-center text-sm font-semibold"
        style={{ color: 'hsl(42 82% 38%)' }}
        role="status"
        initial={flash ? { scale: 0.6, rotate: -6 } : false}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 600, damping: 12 }}
      >
        {flash}
      </motion.p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) send({ type: 'pz_guess', text })
          setText('')
        }}
      >
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={40}
          autoComplete="off"
          placeholder="¿Qué es?"
          className="w-full min-w-0 rounded-2xl border border-line bg-paper px-4 py-3 text-lg shadow-md outline-none focus:border-ink"
        />
        <button type="submit" className="rounded-2xl px-5 font-semibold text-white shadow-md" style={{ background: colorOf(me) }}>
          Enviar
        </button>
      </form>
    </div>
  )
}

function WordBar({ game, me, left, colorOf }) {
  const isDrawer = game.drawer === me
  const drawing = game.phase === 'drawing'
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold" style={{ color: colorOf(game.drawer) }}>
            {isDrawer ? 'Dibujas tú' : `Dibuja ${game.drawer}`}
          </p>
          {drawing && (
            <p className="flex flex-wrap gap-x-2 gap-y-0.5 font-display text-xl font-extrabold uppercase tracking-[0.2em] sm:text-2xl">
              {game.mask.map((ch, i) =>
                ch === ' ' ? (
                  <span key={i} className="w-2" />
                ) : (
                  <motion.span
                    key={`${i}-${ch ?? ''}`}
                    className={`inline-block ${ch ? '' : 'text-muted'}`}
                    initial={ch && !isDrawer ? { y: -18, scale: 1.8, opacity: 0 } : false}
                    animate={{ y: 0, scale: 1, opacity: 1 }}
                    transition={spring}
                  >
                    {ch ?? '_'}
                  </motion.span>
                ),
              )}
              {!isDrawer && <span className="self-center text-sm font-normal normal-case tracking-normal text-muted">{game.mask.filter((c) => c !== ' ').length} letras</span>}
            </p>
          )}
        </div>
        {drawing && left != null && (
          <motion.span
            key={left}
            className={`font-display text-2xl font-extrabold tabular-nums ${left <= 10 ? 'text-danger' : ''}`}
            initial={left <= 10 ? { scale: 1.5 } : false}
            animate={{ scale: 1 }}
            transition={spring}
          >
            {left}
          </motion.span>
        )}
      </div>
      {drawing && <TimerBar seconds={game.drawSeconds} resetKey={game.turn} msLeft={game.turnEndsInMs} color={colorOf(game.drawer)} />}
    </div>
  )
}

function Tools({ tool, setTool, onUndo, onClear }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-paper/95 p-2 shadow-lg backdrop-blur sm:gap-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Colores">
        {PALETTE.map((c) => (
          <button
            key={c}
            onClick={() => setTool({ ...tool, color: c })}
            aria-label={`Color ${c}`}
            aria-pressed={tool.color === c}
            className={`h-7 w-7 rounded-full sm:h-8 sm:w-8 ${tool.color === c ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : ''}`}
            style={{ background: c }}
          />
        ))}
      </div>
      <div className="flex items-center gap-1.5" role="group" aria-label="Grosor">
        {SIZES.map((s) => (
          <button
            key={s}
            onClick={() => setTool({ ...tool, size: s })}
            aria-label={`Grosor ${s}`}
            aria-pressed={tool.size === s}
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${tool.size === s ? 'bg-ink' : 'bg-stone'}`}
          >
            <span
              className="rounded-full"
              style={{ width: 4 + s * 0.6, height: 4 + s * 0.6, background: tool.size === s ? 'white' : 'var(--color-ink)' }}
            />
          </button>
        ))}
      </div>
      <button
        onClick={() => setTool({ ...tool, color: ERASER, size: Math.max(tool.size, 24) })}
        aria-pressed={tool.color === ERASER}
        className={`rounded-xl px-3 py-2 text-sm font-semibold ${tool.color === ERASER ? 'bg-ink text-white' : 'bg-stone'}`}
      >
        Borrador
      </button>
      <div className="flex gap-1.5">
        <button onClick={onUndo} className="rounded-xl bg-stone px-3 py-2 text-sm font-semibold">
          Deshacer
        </button>
        <button onClick={onClear} className="rounded-xl bg-stone px-3 py-2 text-sm font-semibold">
          Borrar todo
        </button>
      </div>
    </div>
  )
}

function Choosing({ game, me, left, send, colorOf }) {
  const isDrawer = game.drawer === me
  return (
    <div className="flex w-full flex-col items-center justify-center gap-3 rounded-[2rem] bg-paper/95 p-5 text-center shadow-xl backdrop-blur">
      {isDrawer ? (
        <>
          <p className="font-display text-2xl font-extrabold">¿Qué quieres dibujar?</p>
          <div className="flex flex-wrap justify-center gap-3">
            {game.choices.map((w, i) => (
              <motion.button
                key={w}
                initial={{ y: 30, opacity: 0, rotate: (i - 1) * 8 }}
                animate={{ y: 0, opacity: 1, rotate: (i - 1) * 2 }}
                whileHover={{ rotate: 0, y: -4 }}
                transition={{ ...spring, delay: 0.08 * i }}
                onClick={() => send({ type: 'pz_choose', index: i })}
                className="rounded-2xl px-5 py-3 font-display text-xl font-bold text-white"
                style={{ background: colorOf(me) }}
              >
                {w}
              </motion.button>
            ))}
          </div>
          <p className="text-sm text-muted">Si no eliges en {left ?? '…'} s, se escoge una sola.</p>
        </>
      ) : (
        <>
          <p className="font-display text-2xl font-extrabold">
            <span style={{ color: colorOf(game.drawer) }}>{game.drawer}</span> está eligiendo qué dibujar
            <span className="animate-pulse">…</span>
          </p>
          <p className="text-muted">Prepárate para adivinar.</p>
        </>
      )}
    </div>
  )
}

function TurnOver({ game, me, left, send, colorOf }) {
  const r = game.result
  const last = game.turn >= game.totalTurns
  return (
    <div className="pop w-full rounded-[2rem] p-5 text-white shadow-xl" style={{ background: r.guesser ? colorOf(r.guesser) : 'var(--color-ink)' }}>
      <p className="text-sm font-semibold text-white/80">La palabra era</p>
      <p className="font-display text-3xl font-extrabold uppercase tracking-wider">{r.word}</p>
      <p className="mt-1 text-white/90">
        {r.guesser
          ? `${r.guesser === me ? '¡Lo adivinaste!' : `¡${r.guesser} lo adivinó!`} +${r.points[r.guesser]} para ${r.guesser === me ? 'ti' : r.guesser}, +${r.points[r.drawer]} para ${r.drawer === me ? 'ti' : r.drawer}.`
          : 'Se acabó el tiempo y nadie lo adivinó.'}
      </p>
      <button onClick={() => send({ type: 'next_round' })} className="mt-3 rounded-xl bg-white px-4 py-2 font-semibold text-ink">
        {last ? 'Ver resultados' : `Siguiente turno${left != null ? ` (${left})` : ''}`}
      </button>
    </div>
  )
}

function Chat({ game, me, colorOf }) {
  const listRef = useRef(null)
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [game.guesses.length])

  return (
    <section className="flex flex-col rounded-[1.6rem] bg-paper p-4 lg:max-h-[34rem]">
      <h2 className="font-bold">Intentos</h2>
      <ol ref={listRef} className="mt-2 max-h-60 flex-1 space-y-1.5 overflow-y-auto lg:max-h-none">
        {game.guesses.length === 0 && (
          <li className="text-sm text-muted">{game.drawer === me ? 'Aquí verás lo que va diciendo tu pareja.' : 'Escribe abajo lo que crees que es.'}</li>
        )}
        {game.guesses.map((g, i) => (
          <motion.li
            key={i}
            className="text-sm"
            initial={{ opacity: 0, x: -12, scale: g.correct ? 0.6 : 1 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={spring}
            style={{ transformOrigin: 'left center' }}
          >
            {g.correct ? (
              <span className="font-semibold" style={{ color: 'hsl(148 42% 34%)' }}>
                {g.player === me ? '¡Adivinaste!' : `¡${g.player} adivinó!`}
              </span>
            ) : (
              <>
                <span className="font-semibold" style={{ color: colorOf(g.player) }}>
                  {g.player === me ? 'Tú' : g.player}:
                </span>{' '}
                {g.text}
              </>
            )}
          </motion.li>
        ))}
      </ol>
      {game.phase === 'drawing' && game.drawer === me && <p className="mt-2 text-xs text-muted">Pinta directo sobre el caballete. Tu pareja escribe sus intentos.</p>}
    </section>
  )
}

function Final({ game, me, send, colorOf }) {
  return (
    <div className="mt-4">
      <h1 className="text-4xl font-extrabold">{winnerTitle(game.scores)}</h1>
      <div className="mt-4 flex flex-wrap gap-3">
        {Object.entries(game.scores).map(([p, n]) => (
          <div key={p} className="rounded-2xl bg-paper px-5 py-3">
            <p className="font-semibold" style={{ color: colorOf(p) }}>{p}{p === me && ' (tú)'}</p>
            <p className="font-display text-4xl font-extrabold"><AnimatedNumber value={n} from={0} duration={1} /></p>
          </div>
        ))}
      </div>
      <h2 className="mt-8 text-2xl font-bold">Sus dibujos</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {game.history.map((h, i) => (
          // the drawings are laid out like photos on a table
          <motion.figure
            key={h.turn}
            className="overflow-hidden rounded-2xl bg-paper p-2 shadow-sm"
            initial={{ opacity: 0, y: 40, rotate: i % 2 ? 6 : -6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, rotate: i % 2 ? 1 : -1, scale: 1 }}
            whileHover={{ rotate: 0, scale: 1.03 }}
            transition={{ ...softSpring, delay: 0.3 + 0.12 * i }}
          >
            <DrawingCanvas strokes={game.drawings[i] ?? []} />
            <figcaption className="px-2 py-2 text-sm">
              <span className="font-display font-bold uppercase tracking-wide">{h.word}</span>
              <span className="text-muted">
                {' '}· de <span style={{ color: colorOf(h.drawer) }}>{h.drawer}</span>
                {h.guesser ? ' · adivinado' : ' · nadie lo adivinó'}
              </span>
            </figcaption>
          </motion.figure>
        ))}
      </div>
      <EndActions send={send} replay={{ type: 'start_game', game: 'pinturillo', ...game.options }} />
    </div>
  )
}
