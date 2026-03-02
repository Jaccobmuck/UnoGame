export type CardColor = 'R' | 'G' | 'B' | 'Y' | 'W'
export type CardKind = 'number' | 'action' | 'wild'
export type ActionValue = 'skip' | 'reverse' | 'draw2'
export type WildValue = 'wild' | 'wild4'
export type CardValue = number | ActionValue | WildValue

export type Card = {
  id: string
  color: CardColor
  kind: CardKind
  value: CardValue
}

export type PublicPlayer = {
  id: string
  name: string
  connected: boolean
  handCount: number
}

export type RoomStatePublic = {
  code: string
  hostPlayerId: string
  gameStarted: boolean
  players: PublicPlayer[]
  currentTurnPlayerId: string
  direction: 1 | -1
  pendingDrawCount: number
  topDiscardCard: Card
  currentColor: 'R' | 'G' | 'B' | 'Y'
  unoWindowPlayerId?: string
}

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
