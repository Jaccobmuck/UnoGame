import type { Card, RoomStatePublic } from './types.js'

export type ClientToServerMessage =
  | { type: 'CREATE_ROOM'; payload: { name: string } }
  | { type: 'JOIN_ROOM'; payload: { roomCode: string; name: string } }
  | { type: 'RECONNECT'; payload: { roomCode: string; reconnectToken: string } }
  | { type: 'START_GAME'; payload: { roomCode: string } }
  | { type: 'PLAY_CARD'; payload: { roomCode: string; cardId: string; chosenColor?: 'R' | 'G' | 'B' | 'Y' } }
  | { type: 'DRAW_CARD'; payload: { roomCode: string } }
  | { type: 'CALL_UNO'; payload: { roomCode: string } }
  | { type: 'CATCH_UNO'; payload: { roomCode: string; targetPlayerId: string } }
  | { type: 'LEAVE_ROOM'; payload: { roomCode: string } }

export type ServerToClientMessage =
  | { type: 'ROOM_CREATED'; payload: { roomCode: string; playerId: string; reconnectToken: string; roomStatePublic: RoomStatePublic } }
  | { type: 'ROOM_JOINED'; payload: { roomCode: string; playerId: string; reconnectToken: string; roomStatePublic: RoomStatePublic } }
  | { type: 'ROOM_UPDATE'; payload: { roomStatePublic: RoomStatePublic } }
  | { type: 'HAND_UPDATE'; payload: { yourHand: Card[] } }
  | { type: 'ERROR'; payload: { message: string } }
  | { type: 'GAME_OVER'; payload: { winnerPlayerId: string; winnerName: string } }

export function safeJsonParse(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}
