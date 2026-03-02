import type WebSocket from 'ws'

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

export type Player = {
  id: string
  name: string
  ws?: WebSocket
  connected: boolean
  hand: Card[]
  unoDeclared: boolean
  reconnectToken: string
  lastActionAt: number
}

export type PublicPlayer = {
  id: string
  name: string
  connected: boolean
  handCount: number
}

export type Room = {
  code: string
  hostPlayerId: string
  players: Player[]
  drawPile: Card[]
  discardPile: Card[]
  currentColor: Exclude<CardColor, 'W'>
  currentTopCard: Card
  direction: 1 | -1
  turnIndex: number
  pendingDrawCount: number
  gameStarted: boolean
  unoWindowPlayerId?: string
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
  currentColor: Exclude<CardColor, 'W'>
  unoWindowPlayerId?: string
}
