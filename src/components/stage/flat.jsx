/**
 * Phones get flat 2D boards instead of the 3D stage: lighter, faster and
 * easier to tap. `useIsPhone` tells the games which one to mount and
 * `FlatStage` is the box a 2D board draws in: the part of the stage the HUD
 * (plates on top, banner at the bottom) leaves free, measured by StageLayout.
 */
import { useEffect, useState } from 'react'

export const PHONE_QUERY = '(max-width: 767px)'

export function useIsPhone() {
  const [phone, setPhone] = useState(() => window.matchMedia?.(PHONE_QUERY).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.(PHONE_QUERY)
    if (!mq) return
    const onChange = () => setPhone(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return phone
}

/**
 * Free area of the stage. Children can size themselves with container units
 * (`100cqw`, `100cqh`), e.g. `min(100cqw, 100cqh)` for a square board.
 */
export function FlatStage({ insets, children, className = '', label }) {
  return (
    <div
      className={`absolute inset-x-0 flex items-center justify-center px-2 ${className}`}
      style={{ top: insets?.top ?? 64, bottom: insets?.bottom ?? 96, containerType: 'size' }}
      aria-label={label}
    >
      {children}
    </div>
  )
}
