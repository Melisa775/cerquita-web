import { useImperativeHandle, useRef } from 'react'
import { motion } from 'motion/react'
import { FlatStage } from '../../components/stage/flat'

const SIZE = 15
const PREMIUM = {
  TP: { bg: '#E0605A', fg: '#FFFFFF', label: '3P' },
  DP: { bg: '#F4C4D2', fg: '#7A2E45', label: '2P' },
  TL: { bg: '#4E8FD6', fg: '#FFFFFF', label: '3L' },
  DL: { bg: '#BFE1F2', fg: '#24506E', label: '2L' },
}

/**
 * Palabras cruzadas on phones: the flat 15×15 board. Tap an empty square to
 * put the chosen rack letter there and one of your yellow letters to take it
 * back; letters dragged from the rack land through `cellAtScreen`, like on
 * the 3D board.
 */
export default function CrosswordsFlat({ state, onPick, insets, ref }) {
  const { board, premiums, values, pending, last, canPlace } = state
  const box = useRef(null)
  useImperativeHandle(ref, () => ({
    call: (method, x, y) => {
      if (method !== 'cellAtScreen' || !box.current) return undefined
      const r = box.current.getBoundingClientRect()
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null
      return [Math.min(SIZE - 1, Math.floor(((y - r.top) / r.height) * SIZE)), Math.min(SIZE - 1, Math.floor(((x - r.left) / r.width) * SIZE))]
    },
  }))

  const prem = new Map(premiums.map(([r, c, k]) => [`${r},${c}`, k]))
  const pend = new Map(pending.map((p) => [`${p.r},${p.c}`, p]))
  const fresh = new Map((last?.cells ?? []).map(([r, c], i) => [`${r},${c}`, i]))
  const side = 'min(100cqw, 100cqh)'
  const font = `calc(${side} / ${SIZE} * 0.58)`

  return (
    <FlatStage insets={insets} className="!px-1">
      <div ref={box} className="grid rounded-lg bg-[#6B4A30] p-[3px] shadow-[0_14px_30px_-14px_rgba(34,37,46,.7)]" style={{ width: side, height: side, gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${SIZE}, minmax(0, 1fr))`, gap: 1 }}>
        {board.flatMap((row, r) =>
          row.map((cell, c) => {
            const id = `${r},${c}`
            const p = pend.get(id)
            const st = prem.get(id) ? PREMIUM[prem.get(id)] : null
            const tile = p ?? cell
            const canTap = p || (canPlace && !cell)
            return (
              <button
                key={id}
                type="button"
                disabled={!canTap}
                onClick={() => canTap && onPick?.({ kind: p ? 'pending' : 'cell', id })}
                className="relative flex items-center justify-center overflow-hidden rounded-[3px] font-display font-extrabold leading-none"
                style={{ background: st?.bg ?? '#F1EBDD', color: st?.fg ?? '#C4473A', fontSize: `calc(${font} * 0.6)`, outline: canPlace && !cell && !p ? '1px dashed rgba(34,37,46,.25)' : undefined }}
                aria-label={tile ? `${tile.letter} en ${r + 1},${c + 1}` : `Casilla ${r + 1},${c + 1}`}
              >
                {!tile && (r === 7 && c === 7 ? <span style={{ fontSize: font }}>★</span> : st?.label)}
                {tile && (
                  <motion.span
                    key={p ? 'p' : 'placed'}
                    initial={fresh.has(id) || p ? { scale: 0.4, y: -8 } : false}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 22, delay: p ? 0 : (fresh.get(id) ?? 0) * 0.08 }}
                    className="absolute inset-0 flex items-center justify-center rounded-[3px] shadow-[0_1px_0_rgba(0,0,0,.25)]"
                    style={{ background: p ? '#FBE38E' : fresh.has(id) ? '#FFF4D6' : '#F6EBD2', color: tile.blank ? '#3E6FA8' : '#22252E', fontSize: font }}
                  >
                    {tile.letter}
                    {!tile.blank && values[tile.letter] != null && <sub className="absolute bottom-[1px] right-[1px] text-[6px] font-bold">{values[tile.letter]}</sub>}
                  </motion.span>
                )}
              </button>
            )
          }),
        )}
      </div>
    </FlatStage>
  )
}
