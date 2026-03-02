import React from 'react'
import type { ClientToServerMessage, RoomStatePublic, ServerToClientMessage, Card } from '../types'

type WsState = {
  connected: boolean
  room?: RoomStatePublic
  hand: Card[]
  playerId?: string
  reconnectToken?: string
}

export function useUnoWebSocket(serverUrl: string, toast: (m: string) => void) {
  const [state, setState] = React.useState<WsState>({ connected: false, hand: [] })
  const wsRef = React.useRef<WebSocket | null>(null)

  const isServerMessage = React.useCallback((m: unknown): m is ServerToClientMessage => {
    return !!m && typeof m === 'object' && 'type' in (m as Record<string, unknown>)
  }, [])

  React.useEffect(() => {
    if (!serverUrl) return
    const ws = new WebSocket(serverUrl)
    wsRef.current = ws

    ws.onopen = () => setState((s) => ({ ...s, connected: true }))
    ws.onclose = () => setState((s) => ({ ...s, connected: false }))

    ws.onmessage = (ev) => {
      let raw: unknown
      try {
        raw = JSON.parse(ev.data)
      } catch {
        toast('Bad server message')
        return
      }

      if (!isServerMessage(raw)) {
        toast('Bad server message')
        return
      }

      const msg = raw as ServerToClientMessage

      if (msg.type === 'ERROR') {
        toast(msg.payload.message)
        return
      }

      if (msg.type === 'ROOM_CREATED' || msg.type === 'ROOM_JOINED') {
        setState((s) => ({
          ...s,
          room: msg.payload.roomStatePublic,
          playerId: msg.payload.playerId,
          reconnectToken: msg.payload.reconnectToken
        }))
        return
      }

      if (msg.type === 'ROOM_UPDATE') {
        setState((s) => ({ ...s, room: msg.payload.roomStatePublic }))
        return
      }

      if (msg.type === 'HAND_UPDATE') {
        setState((s) => ({ ...s, hand: msg.payload.yourHand }))
        return
      }

      if (msg.type === 'GAME_OVER') {
        toast(`Game Over: ${msg.payload.winnerName} won!`)
        return
      }
    }

    return () => {
      ws.close()
      wsRef.current = null
    }
  }, [serverUrl, toast])

  const send = React.useCallback((m: ClientToServerMessage) => {
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      toast('Not connected to server')
      return
    }
    ws.send(JSON.stringify(m))
  }, [toast])

  return { state, send }
}
