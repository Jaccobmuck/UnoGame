import 'dotenv/config'
import { WebSocketServer } from 'ws'
import type WebSocket from 'ws'
import type { RawData } from 'ws'
import { safeJsonParse, type ClientToServerMessage, type ServerToClientMessage } from './protocol.js'
import type { Player, Room } from './types.js'
import { addPlayer, callUno, catchUno, createRoom, drawAction, playCard, publicState, startGame } from './room.js'

const HOST = process.env.HOST ?? '0.0.0.0'
const PORT = Number(process.env.PORT ?? '8080')

const wss = new WebSocketServer({ host: HOST, port: PORT })

const rooms = new Map<string, Room>()
const wsToPlayer = new Map<WebSocket, { roomCode: string; playerId: string }>()

function send(ws: WebSocket, msg: ServerToClientMessage): void {
  ws.send(JSON.stringify(msg))
}

function broadcastRoom(room: Room): void {
  const msg: ServerToClientMessage = { type: 'ROOM_UPDATE', payload: { roomStatePublic: publicState(room) } }
  for (const p of room.players) {
    if (p.ws && p.connected) send(p.ws, msg)
  }
}

function sendHand(player: Player): void {
  if (!player.ws || !player.connected) return
  send(player.ws, { type: 'HAND_UPDATE', payload: { yourHand: player.hand } })
}

function error(ws: WebSocket, message: string): void {
  send(ws, { type: 'ERROR', payload: { message } })
}

function findRoom(code: string): Room | undefined {
  return rooms.get(code.toUpperCase())
}

function getPlayer(room: Room, playerId: string): Player | undefined {
  return room.players.find((p) => p.id === playerId)
}

function rateLimit(player: Player): { ok: true } | { ok: false; reason: string } {
  const now = Date.now()
  const minIntervalMs = 250
  if (now - player.lastActionAt < minIntervalMs) return { ok: false, reason: 'You are clicking too fast. Please slow down.' }
  player.lastActionAt = now
  return { ok: true }
}

wss.on('connection', (ws: WebSocket) => {
  ws.on('message', (data) => {
    const d = data as RawData
    const raw = d.toString()
    const parsed = safeJsonParse(raw)
    if (!parsed || typeof parsed !== 'object') {
      error(ws, 'Invalid JSON message.')
      return
    }

    const msg = parsed as ClientToServerMessage

    if (!('type' in msg)) {
      error(ws, 'Message missing type.')
      return
    }

    try {
      handleMessage(ws, msg)
    } catch (e) {
      console.error(e)
      error(ws, 'Server error processing your request.')
    }
  })

  ws.on('close', () => {
    const mapping = wsToPlayer.get(ws)
    if (!mapping) return
    wsToPlayer.delete(ws)

    const room = findRoom(mapping.roomCode)
    if (!room) return

    const player = getPlayer(room, mapping.playerId)
    if (!player) return
    player.connected = false
    player.ws = undefined
    broadcastRoom(room)
  })
})

function handleMessage(ws: WebSocket, msg: ClientToServerMessage): void {
  switch (msg.type) {
    case 'CREATE_ROOM': {
      const name = msg.payload?.name?.trim()
      if (!name) return error(ws, 'Name is required.')
      const { room, host } = createRoom(name)
      rooms.set(room.code, room)
      host.ws = ws
      wsToPlayer.set(ws, { roomCode: room.code, playerId: host.id })
      send(ws, {
        type: 'ROOM_CREATED',
        payload: {
          roomCode: room.code,
          playerId: host.id,
          reconnectToken: host.reconnectToken,
          roomStatePublic: publicState(room)
        }
      })
      sendHand(host)
      return
    }

    case 'JOIN_ROOM': {
      const roomCode = msg.payload?.roomCode?.toUpperCase()
      const name = msg.payload?.name?.trim()
      if (!roomCode || !name) return error(ws, 'roomCode and name are required.')
      const room = findRoom(roomCode)
      if (!room) return error(ws, 'Room not found.')
      if (room.players.length >= 10) return error(ws, 'Room is full (max 10).')
      if (room.gameStarted) return error(ws, 'Game already started. Please reconnect if you were in this game.')

      const p = addPlayer(room, name)
      p.ws = ws
      wsToPlayer.set(ws, { roomCode: room.code, playerId: p.id })

      send(ws, {
        type: 'ROOM_JOINED',
        payload: {
          roomCode: room.code,
          playerId: p.id,
          reconnectToken: p.reconnectToken,
          roomStatePublic: publicState(room)
        }
      })
      sendHand(p)
      broadcastRoom(room)
      return
    }

    case 'RECONNECT': {
      const roomCode = msg.payload?.roomCode?.toUpperCase()
      const token = msg.payload?.reconnectToken
      if (!roomCode || !token) return error(ws, 'roomCode and reconnectToken are required.')
      const room = findRoom(roomCode)
      if (!room) return error(ws, 'Room not found.')
      const p = room.players.find((x) => x.reconnectToken === token)
      if (!p) return error(ws, 'Reconnect token not recognized for this room.')

      p.ws = ws
      p.connected = true
      wsToPlayer.set(ws, { roomCode: room.code, playerId: p.id })

      send(ws, {
        type: 'ROOM_JOINED',
        payload: {
          roomCode: room.code,
          playerId: p.id,
          reconnectToken: p.reconnectToken,
          roomStatePublic: publicState(room)
        }
      })
      sendHand(p)
      broadcastRoom(room)
      return
    }

    default: {
      const mapping = wsToPlayer.get(ws)
      if (!mapping) return error(ws, 'You must create/join a room first.')
      const room = findRoom(mapping.roomCode)
      if (!room) return error(ws, 'Room not found.')
      const player = getPlayer(room, mapping.playerId)
      if (!player) return error(ws, 'Player not found.')

      const rl = rateLimit(player)
      if (!rl.ok) return error(ws, rl.reason)

      if (msg.type === 'START_GAME') {
        if (player.id !== room.hostPlayerId) return error(ws, 'Only host can start the game.')
        const res = startGame(room)
        if (!res.ok) return error(ws, res.reason)
        broadcastRoom(room)
        for (const p of room.players) sendHand(p)
        return
      }

      if (msg.type === 'PLAY_CARD') {
        const { cardId, chosenColor } = msg.payload
        const res = playCard(room, player.id, cardId, chosenColor)
        if (!res.ok) return error(ws, res.reason)

        // Check win condition after successful play
        const justPlayed = getPlayer(room, player.id)!
        if (justPlayed.hand.length === 0) {
          for (const p of room.players) {
            if (p.ws && p.connected) {
              send(p.ws, { type: 'GAME_OVER', payload: { winnerPlayerId: justPlayed.id, winnerName: justPlayed.name } })
            }
          }
          room.gameStarted = false
        }

        broadcastRoom(room)
        for (const p of room.players) sendHand(p)
        return
      }

      if (msg.type === 'DRAW_CARD') {
        const res = drawAction(room, player.id)
        if (!res.ok) return error(ws, res.reason)
        broadcastRoom(room)
        for (const p of room.players) sendHand(p)
        return
      }

      if (msg.type === 'CALL_UNO') {
        const res = callUno(room, player.id)
        if (!res.ok) return error(ws, res.reason)
        broadcastRoom(room)
        for (const p of room.players) sendHand(p)
        return
      }

      if (msg.type === 'CATCH_UNO') {
        const res = catchUno(room, player.id, msg.payload.targetPlayerId)
        if (!res.ok) return error(ws, res.reason)
        broadcastRoom(room)
        for (const p of room.players) sendHand(p)
        return
      }

      if (msg.type === 'LEAVE_ROOM') {
        player.connected = false
        player.ws = undefined
        wsToPlayer.delete(ws)
        broadcastRoom(room)
        return
      }

      return error(ws, 'Unknown message type.')
    }
  }
}

console.log(`[UNO server] listening on ws://${HOST}:${PORT}`)
