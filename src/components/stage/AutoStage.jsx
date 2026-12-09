import { forwardRef } from 'react'
import Stage3D from './Stage3D'
import { useIsPhone } from './flat'

/**
 * The game's board: the 3D stage on computers and tablets, the game's flat
 * 2D board (`flat`) on phones. Both get the same `state` and report taps
 * through the same `onPick`, so the game itself doesn't change. A flat board
 * that needs to answer `ref.current.call(...)` (like cellAtScreen) takes the
 * ref as a prop and sets it with useImperativeHandle.
 */
const AutoStage = forwardRef(function AutoStage({ flat: Flat, ...props }, ref) {
  const phone = useIsPhone()
  if (phone && Flat) {
    if (!props.state) return null // some games build their state a moment later (portraits, icons)
    return <Flat ref={ref} state={props.state} onPick={props.onPick} insets={props.insets} label={props.label?.replace(/ en 3D$/, '')} />
  }
  return <Stage3D ref={ref} {...props} />
})

export default AutoStage
