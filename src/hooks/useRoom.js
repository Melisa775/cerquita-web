import { useCallback, useEffect, useRef, useState } from 'react'
import { socketUrl } from '../lib/api'

/**
 * Real-time connection to a room.
 * The server sends a full state snapshot on every change; this only keeps
 * the latest one and reconnects if the connection drops.
 *
 * A phone that sleeps or changes networks can leave a socket that looks open
 * but is dead (no onclose ever fires), freezing the game on an old state. So
 * the client pings every PING_MS, and if nothing arrives for STALE_MS, or right
 * after coming back to the tab, it drops the socket and connects again.
 */
const PING_MS = 15000
const STALE_MS = 35000
const WAKE_CHECK_MS = 4000
export function useRoom(code, name) {
  const [room, setRoom] = useState(null)
  const [status, setStatus] = useState('connecting') // connecting | open | reconnecting | closed
  const [error, setError] = useState(null)
  const [errorId, setErrorId] = useState(0) // changes with every error, even if the text repeats
  const [fatal, setFatal] = useState(null)
  const wsRef = useRef(null)
  const listeners = useRef(new Set()) // small game events (e.g. strokes)

  useEffect(() => {
    let stopped = false
    let attempts = 0
    let takenRetries = 0 // see name_taken below
    let retryTimer
    let wakeTimer
    let lastHeard = Date.now()

    // Drop a socket that stopped answering and connect again right away
    // (closing a dead socket can take long to fire onclose, so don't wait for it)
    function restart() {
      const ws = wsRef.current
      if (!ws || stopped) return
      ws.onopen = ws.onmessage = ws.onclose = null
      try { ws.close() } catch { /* already closed */ }
      clearTimeout(retryTimer)
      setStatus('reconnecting')
      connect()
    }

    function ping() {
      const ws = wsRef.current
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'ping' }))
    }

    const heartbeat = setInterval(() => {
      const ws = wsRef.current
      if (!ws || ws.readyState !== WebSocket.OPEN) return
      if (Date.now() - lastHeard > STALE_MS) restart()
      else ping()
    }, PING_MS)

    // Back from the background or from a network change: check at once
    function wake() {
      if (document.visibilityState === 'hidden' || stopped) return
      const ws = wsRef.current
      if (!ws || ws.readyState !== WebSocket.OPEN) return
      const sent = Date.now()
      ping()
      clearTimeout(wakeTimer)
      wakeTimer = setTimeout(() => {
        if (lastHeard < sent) restart()
      }, WAKE_CHECK_MS)
    }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)

    function connect() {
      const ws = new WebSocket(socketUrl(code, name))
      wsRef.current = ws

      ws.onopen = () => {
        attempts = 0
        lastHeard = Date.now()
        setStatus('open')
      }
      ws.onmessage = (event) => {
        lastHeard = Date.now()
        const msg = JSON.parse(event.data)
        if (msg.type === 'pong') return
        if (msg.type === 'room_state') {
          takenRetries = 0
          setRoom(msg)
          setError(null)
        } else if (msg.type === 'game_event') {
          listeners.current.forEach((fn) => fn(msg.event))
        } else if (msg.type === 'error') {
          if (msg.fatal && msg.code === 'name_taken' && takenRetries < 25) {
            // Usually our own previous connection (a reload, a phone waking up, or React
            // mounting twice in development) that the server hasn't dropped yet. The
            // server drops dead connections after 45 s, so keep trying for about a minute
            takenRetries += 1
            attempts = 0
          } else if (msg.fatal) {
            stopped = true
            setFatal(msg.message)
          } else {
            setError(msg.message)
            setErrorId((n) => n + 1)
          }
        }
      }
      ws.onclose = () => {
        if (stopped) {
          setStatus('closed')
          return
        }
        attempts += 1
        setStatus('reconnecting')
        const delay = takenRetries && attempts === 1 ? (takenRetries < 3 ? 600 : 2500) : Math.min(1000 * 2 ** attempts, 10000)
        retryTimer = setTimeout(connect, delay)
      }
    }

    connect()
    return () => {
      stopped = true
      clearTimeout(retryTimer)
      clearTimeout(wakeTimer)
      clearInterval(heartbeat)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      wsRef.current?.close()
    }
  }, [code, name])

  const send = useCallback((msg) => {
    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg))
  }, [])

  const subscribe = useCallback((fn) => {
    listeners.current.add(fn)
    return () => listeners.current.delete(fn)
  }, [])

  return { room, status, error, errorId, fatal, send, subscribe }
}
