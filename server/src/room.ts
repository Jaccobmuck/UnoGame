import crypto from 'node:crypto'
import type { Card, Player, Room, RoomStatePublic } from './types.js'
import { canPlayOnTop, createDeck, isColorCard, nextTurnIndex, shuffle } from './uno.js'

function randomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 5; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)]
  return out
}

function randomToken(): string {
  return crypto.randomBytes(16).toString('hex')
}

function randomId(): string {
  return crypto.randomBytes(8).toString('hex')
}

export function createRoom(hostName: string): { room: Room; host: Player } {
  const host: Player = {
    id: randomId(),
    name: hostName,
    connected: true,
    hand: [],
    unoDeclared: false,
    reconnectToken: randomToken(),
    lastActionAt: 0
  }

  const placeholderCard: Card = { id: randomId(), color: 'R', kind: 'number', value: 0 }

  const room: Room = {
    code: randomCode(),
    hostPlayerId: host.id,
    players: [host],
    drawPile: [],
    discardPile: [],
    currentColor: 'R',
    currentTopCard: placeholderCard,
    direction: 1,
    turnIndex: 0,
    pendingDrawCount: 0,
    gameStarted: false
  }

  return { room, host }
}

export function addPlayer(room: Room, name: string): Player {
  const p: Player = {
    id: randomId(),
    name,
    connected: true,
    hand: [],
    unoDeclared: false,
    reconnectToken: randomToken(),
    lastActionAt: 0
  }
  room.players.push(p)
  return p
}

export function publicState(room: Room): RoomStatePublic {
  const currentTurnPlayerId = room.players[room.turnIndex]?.id ?? room.hostPlayerId
  return {
    code: room.code,
    hostPlayerId: room.hostPlayerId,
    gameStarted: room.gameStarted,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      connected: p.connected,
      handCount: p.hand.length
    })),
    currentTurnPlayerId,
    direction: room.direction,
    pendingDrawCount: room.pendingDrawCount,
    topDiscardCard: room.currentTopCard,
    currentColor: room.currentColor,
    unoWindowPlayerId: room.unoWindowPlayerId
  }
}

function drawOne(room: Room): Card {
  if (room.drawPile.length === 0) {
    const top = room.discardPile[room.discardPile.length - 1]
    const rest = room.discardPile.slice(0, -1)
    room.drawPile = shuffle(rest)
    room.discardPile = [top]
  }
  const c = room.drawPile.pop()
  if (!c) throw new Error('Draw pile empty')
  return c
}

function advanceTurn(room: Room, steps: number): void {
  room.turnIndex = nextTurnIndex(room.players.length, room.turnIndex, room.direction, steps)
}

export function startGame(room: Room): { ok: true } | { ok: false; reason: string } {
  if (room.gameStarted) return { ok: false, reason: 'Game already started.' }
  if (room.players.length < 2) return { ok: false, reason: 'Need at least 2 players to start.' }

  room.gameStarted = true
  room.direction = 1
  room.pendingDrawCount = 0
  room.unoWindowPlayerId = undefined

  const deck = shuffle(createDeck())
  room.drawPile = deck
  room.discardPile = []

  for (const p of room.players) {
    p.hand = []
    p.unoDeclared = false
  }

  for (let i = 0; i < 7; i++) {
    for (const p of room.players) {
      p.hand.push(drawOne(room))
    }
  }

  // Starting discard:
  // - If Wild Draw Four is drawn, shuffle it back in and draw again.
  // - If Wild is drawn, set a random color and proceed.
  // - If Action is drawn, apply its effect immediately to the first player.
  // Turn starts at host (index 0).
  room.turnIndex = 0

  while (true) {
    const top = drawOne(room)
    if (top.kind === 'wild' && top.value === 'wild4') {
      room.drawPile.unshift(top)
      room.drawPile = shuffle(room.drawPile)
      continue
    }

    room.discardPile.push(top)
    room.currentTopCard = top

    if (top.kind === 'wild') {
      const colors: Room['currentColor'][] = ['R', 'G', 'B', 'Y']
      room.currentColor = colors[Math.floor(Math.random() * colors.length)]
    } else if (isColorCard(top)) {
      room.currentColor = top.color
    }

    if (top.kind === 'action') {
      if (top.value === 'reverse') {
        room.direction = -1
      } else if (top.value === 'skip') {
        advanceTurn(room, 1)
      } else if (top.value === 'draw2') {
        room.pendingDrawCount = 2
      }
    }

    break
  }

  return { ok: true }
}

export function playCard(room: Room, playerId: string, cardId: string, chosenColor?: Room['currentColor']): { ok: true } | { ok: false; reason: string } {
  if (!room.gameStarted) return { ok: false, reason: 'Game has not started.' }

  const current = room.players[room.turnIndex]
  if (!current || current.id !== playerId) return { ok: false, reason: 'It is not your turn.' }

  const player = current
  const cardIndex = player.hand.findIndex((c) => c.id === cardId)
  if (cardIndex === -1) return { ok: false, reason: 'Card not found in your hand.' }

  const card = player.hand[cardIndex]

  const can = canPlayOnTop({
    card,
    top: room.currentTopCard,
    currentColor: room.currentColor,
    pendingDrawCount: room.pendingDrawCount,
    playerHand: player.hand
  })
  if (!can.ok) return { ok: false, reason: can.reason }

  if (card.kind === 'wild') {
    if (!chosenColor) return { ok: false, reason: 'You must choose a color for a Wild card.' }
  }

  // Remove card from hand and discard
  player.hand.splice(cardIndex, 1)
  room.discardPile.push(card)
  room.currentTopCard = card

  // UNO window management
  room.unoWindowPlayerId = undefined
  if (player.hand.length === 1) {
    player.unoDeclared = false
    room.unoWindowPlayerId = player.id
  }

  // Win
  if (player.hand.length === 0) {
    return { ok: true }
  }

  // Update current color
  if (card.kind === 'wild') {
    room.currentColor = chosenColor!
  } else if (isColorCard(card)) {
    room.currentColor = card.color
  }

  let steps = 1

  // Apply effects
  if (card.kind === 'action') {
    if (card.value === 'reverse') {
      room.direction = (room.direction === 1 ? -1 : 1)
      if (room.players.length === 2) {
        // Reverse acts like Skip in 2-player UNO
        steps = 2
      }
    }

    if (card.value === 'skip') {
      steps = 2
    }

    if (card.value === 'draw2') {
      room.pendingDrawCount += 2
    }
  }

  if (card.kind === 'wild' && card.value === 'wild4') {
    room.pendingDrawCount += 4
  }

  advanceTurn(room, steps)
  return { ok: true }
}

export function drawAction(room: Room, playerId: string): { ok: true; playedImmediately: boolean } | { ok: false; reason: string } {
  if (!room.gameStarted) return { ok: false, reason: 'Game has not started.' }
  const current = room.players[room.turnIndex]
  if (!current || current.id !== playerId) return { ok: false, reason: 'It is not your turn.' }

  const player = current

  // If there is a pending draw, must draw full amount and lose turn.
  if (room.pendingDrawCount > 0) {
    const amount = room.pendingDrawCount
    room.pendingDrawCount = 0
    for (let i = 0; i < amount; i++) player.hand.push(drawOne(room))
    room.unoWindowPlayerId = undefined
    advanceTurn(room, 1)
    return { ok: true, playedImmediately: false }
  }

  // Standard draw 1; if playable may play immediately (client can then PLAY_CARD)
  const card = drawOne(room)
  player.hand.push(card)

  const can = canPlayOnTop({
    card,
    top: room.currentTopCard,
    currentColor: room.currentColor,
    pendingDrawCount: room.pendingDrawCount,
    playerHand: player.hand
  })

  if (can.ok) {
    return { ok: true, playedImmediately: true }
  }

  room.unoWindowPlayerId = undefined
  advanceTurn(room, 1)
  return { ok: true, playedImmediately: false }
}

export function callUno(room: Room, playerId: string): { ok: true } | { ok: false; reason: string } {
  const p = room.players.find((x) => x.id === playerId)
  if (!p) return { ok: false, reason: 'Player not found.' }
  if (!room.gameStarted) return { ok: false, reason: 'Game has not started.' }
  if (p.hand.length !== 1) return { ok: false, reason: 'You can only call UNO when you have exactly 1 card.' }
  p.unoDeclared = true
  if (room.unoWindowPlayerId === p.id) room.unoWindowPlayerId = undefined
  return { ok: true }
}

export function catchUno(room: Room, catcherId: string, targetPlayerId: string): { ok: true } | { ok: false; reason: string } {
  if (!room.gameStarted) return { ok: false, reason: 'Game has not started.' }
  if (catcherId === targetPlayerId) return { ok: false, reason: 'You cannot catch yourself.' }

  const catcher = room.players.find((p) => p.id === catcherId)
  const target = room.players.find((p) => p.id === targetPlayerId)
  if (!catcher || !target) return { ok: false, reason: 'Player not found.' }

  if (room.unoWindowPlayerId !== targetPlayerId) {
    return { ok: false, reason: 'UNO catch window is not open for that player.' }
  }

  if (target.hand.length !== 1 || target.unoDeclared) {
    return { ok: false, reason: 'That player is not eligible for UNO penalty.' }
  }

  target.hand.push(drawOne(room))
  target.hand.push(drawOne(room))
  target.unoDeclared = true
  room.unoWindowPlayerId = undefined
  return { ok: true }
}
